"use server";

import {
  ALLOWED_REFERENCE_TYPES,
  MAX_REFERENCE_BYTES,
  buildReferencePath,
  isReferencePathInScope,
  isValidSubmissionToken,
  validateCustomOrderInput,
  validateReferenceFiles,
  type AllowedReferenceType,
} from "@/lib/custom-order-validation";
import { getPrisma } from "@/lib/prisma/db";
import { guardRateLimit } from "@/lib/security/rate-limit-guard";
import { getReferenceStorage, REFERENCE_BUCKET } from "@/lib/supabase/admin";

/**
 * Server actions for the custom-order flow.
 *
 * Trust model: every value from the browser is untrusted. Field values are
 * validated here (not only in the form), upload targets are chosen by the
 * server, and at submit time the server links *only* attachment rows it
 * previously created for the same submission token after confirming the object
 * really exists in the private bucket with an allowed type and size. The client
 * never names a path it wants linked, so arbitrary-path access is impossible.
 *
 * Storage bodies never pass through the server: the browser uploads straight to
 * Storage with a short-lived signed URL.
 */

export interface ReferenceUploadTarget {
  path: string;
  token: string;
  signedUrl: string;
}

export type PrepareReferenceUploadsResult =
  | { ok: true; submissionToken: string; targets: ReferenceUploadTarget[] }
  | { ok: false; error: string };

/**
 * Mints one upload target per supplied file. The submission token scopes every
 * object path, and the object names are server-generated UUIDs, so paths are
 * unpredictable and can never collide or overwrite.
 */
export async function prepareReferenceUploads(
  rawFiles: unknown,
): Promise<PrepareReferenceUploadsResult> {
  // Rate limited before any Storage call: each accepted request can create up to
  // MAX_REFERENCE_FILES objects, so this is the surface that most needs a bound.
  const limit = await guardRateLimit("customOrderUpload");
  if (!limit.allowed) return { ok: false, error: limit.message };

  const parsed = validateReferenceFiles(rawFiles);
  if (!parsed.ok) {
    return { ok: false, error: Object.values(parsed.errors)[0] ?? "Those files cannot be accepted." };
  }
  if (parsed.data.length === 0) {
    return { ok: false, error: "No reference images were provided." };
  }

  const submissionToken = crypto.randomUUID();

  try {
    const storage = getReferenceStorage();
    const prepared = await Promise.all(parsed.data.map(async (file, index) => {
      const path = buildReferencePath(submissionToken, crypto.randomUUID(), file.contentType);
      const { data, error } = await storage
        .from(REFERENCE_BUCKET)
        .createSignedUploadUrl(path);

      if (error || !data) {
        throw new Error(error?.message ?? "Storage refused to create a signed upload URL.");
      }

      return {
        target: { path, token: data.token, signedUrl: data.signedUrl },
        attachment: {
          submission_token: submissionToken,
          storage_path: path,
          original_filename: file.filename,
          content_type: file.contentType,
          size_bytes: BigInt(file.sizeBytes),
          sort_order: index,
        },
      };
    }));
    // Publish the whole batch together before the browser receives any target.
    await getPrisma().custom_order_attachments.createMany({
      data: prepared.map(({ attachment }) => attachment),
    });

    return { ok: true, submissionToken, targets: prepared.map(({ target }) => target) };
  } catch {
    return {
      ok: false,
      error: "We could not prepare the reference upload right now. Please try again.",
    };
  }
}
export type SubmitCustomOrderResult =
  | { ok: true; requestId: string; submissionToken: string; referenceCount: number }
  | { ok: false; errors: Record<string, string> };

/**
 * Validates and stores one custom request, then links whichever of the
 * submission's uploaded references actually landed.
 *
 * Idempotent: the submission token is UNIQUE, so a retry (double click, network
 * retry, or a lost response) resolves to the same request row rather than
 * creating a duplicate.
 */
export async function submitCustomOrderRequest(
  raw: unknown,
): Promise<SubmitCustomOrderResult> {
  const limit = await guardRateLimit("customOrderSubmit");
  if (!limit.allowed) return { ok: false, errors: { form: limit.message } };

  const input = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};

  // A submission with no references has no upload token yet; mint one here.
  const rawToken = input.submissionToken;
  const providedToken =
    rawToken === undefined || rawToken === null || rawToken === "" ? null : rawToken;
  if (providedToken !== null && !isValidSubmissionToken(providedToken)) {
    return { ok: false, errors: { form: "This request could not be identified. Please reload and try again." } };
  }
  const submissionToken: string = providedToken ?? crypto.randomUUID();

  const parsed = validateCustomOrderInput(input);
  if (!parsed.ok) return { ok: false, errors: parsed.errors };
  const data = parsed.data;

  try {
    const prisma = getPrisma();

    // Only rows this server created for this token, and still unlinked.
    const candidates = await prisma.custom_order_attachments.findMany({
      where: { submission_token: submissionToken, request_id: null },
      select: { id: true, storage_path: true },
    });
    const verified = candidates.length > 0
      ? await Promise.all(candidates.map(async (candidate) => {
          if (!isReferencePathInScope(candidate.storage_path, submissionToken)) return null;

          const { data: info, error } = await getReferenceStorage()
            .from(REFERENCE_BUCKET)
            .info(candidate.storage_path);
          if (error || !info || !ALLOWED_REFERENCE_TYPES.includes(info.contentType as AllowedReferenceType)) {
            return null;
          }
          const size = info.size ?? 0;
          if (size <= 0 || size > MAX_REFERENCE_BYTES) return null;
          return { id: candidate.id, size_bytes: BigInt(size), content_type: info.contentType };
        }))
      : [];

    // Keep storage calls outside the transaction. The request and all verified
    // links commit together, and a simultaneous retry can reuse the first row.
    return await prisma.$transaction(async (tx) => {
      const [created] = await tx.custom_order_requests.createManyAndReturn({
        data: [{
          submission_token: submissionToken,
          name: data.name,
          email: data.email,
          instagram: data.instagram,
          shape: data.shape,
          length: data.length,
          sizing_preference: data.sizingPreference,
          standard_size: data.standardSize,
          custom_measurements: data.customMeasurements,
          color_palette: data.colorPalette,
          concept_description: data.conceptDescription,
          event_date: data.eventDate,
          budget_guidance: data.budgetGuidance,
          additional_notes: data.additionalNotes,
        }],
        skipDuplicates: true,
        select: { id: true },
      });
      const request = created ?? await tx.custom_order_requests.findUniqueOrThrow({
        where: { submission_token: submissionToken },
        select: { id: true },
      });
      for (const attachment of verified) {
        if (!attachment) continue;
        await tx.custom_order_attachments.updateMany({
          where: { id: attachment.id, submission_token: submissionToken, request_id: null },
          data: {
            request_id: request.id,
            size_bytes: attachment.size_bytes,
            content_type: attachment.content_type,
          },
        });
      }
      const referenceCount = await tx.custom_order_attachments.count({
        where: { request_id: request.id },
      });
      // The token is the private tracking credential (`/track/custom/<token>`);
      // the caller already holds it, so echoing it back reveals nothing new.
      return { ok: true, requestId: request.id, submissionToken, referenceCount };
    });
  } catch {
    return {
      ok: false,
      errors: {
        form: "We could not save your request just now. Your details are still here — please try again.",
      },
    };
  }
}
