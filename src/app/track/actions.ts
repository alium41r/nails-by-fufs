"use server";

import { redirect } from "next/navigation";

import { guardRateLimit } from "@/lib/security/rate-limit-guard";
import { normaliseReference, parseContactProof, trackPath } from "@/lib/tracking";
import { findRequestByReference } from "@/lib/tracking-server";

/**
 * "Find an order" on /track.
 *
 * Takes the 8-character reference and the phone number or email used, and
 * redirects to the private tracking page when both match one request. A miss
 * always gets the same message, whichever half was wrong, so the form cannot
 * be used to learn whether a reference or a contact detail exists.
 */

export interface FindRequestState {
  error: string | null;
  field?: "reference" | "contact";
  values: { reference: string; contact: string };
  /** Changes on every attempt so the form can re-mount its fields. */
  attempt: number;
}

const NOT_FOUND =
  "We couldn't find that. Please check your reference and use the same phone number or email you ordered with.";

export async function findMyRequest(previous: FindRequestState, formData: FormData): Promise<FindRequestState> {
  const rawReference = formData.get("reference");
  const rawContact = formData.get("contact");
  const values = {
    reference: typeof rawReference === "string" ? rawReference.slice(0, 40) : "",
    contact: typeof rawContact === "string" ? rawContact.slice(0, 254) : "",
  };
  const attempt = (previous?.attempt ?? 0) + 1;

  const reference = normaliseReference(rawReference);
  if (!reference) {
    return {
      error: "Your reference is the 8 letters and numbers on your confirmation, like 3F9A12BC.",
      field: "reference",
      values,
      attempt,
    };
  }
  const proof = parseContactProof(rawContact);
  if (!proof) {
    return { error: "Please enter the phone number or email you used.", field: "contact", values, attempt };
  }

  const limit = await guardRateLimit("trackingLookup");
  if (!limit.allowed) return { error: limit.message, values, attempt };

  let match: Awaited<ReturnType<typeof findRequestByReference>>;
  try {
    match = await findRequestByReference(reference, proof);
  } catch {
    return { error: "We couldn't search just now. Please try again in a moment.", values, attempt };
  }
  if (!match) return { error: NOT_FOUND, values, attempt };

  // Outside the try: redirect() works by throwing.
  redirect(trackPath(match.kind, match.token));
}
