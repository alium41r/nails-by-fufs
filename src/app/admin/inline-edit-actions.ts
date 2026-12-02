"use server";

import { getAdminUser } from "@/lib/admin/auth";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  SITE_IMAGE_BUCKET,
  isSiteAssetPath,
} from "@/lib/admin/paths";
import { invalidateSiteContent } from "@/lib/catalogue-cache";
import { getPrisma } from "@/lib/prisma/db";
import { isWritableContentKey, writeContentDocument } from "@/lib/site-content";
import {
  CONTENT_KEYS,
  PAGE_TEXT_MAX_LENGTH,
  isPageTextId,
  parseSiteContent,
} from "@/lib/site-content-schema";
import { readContentValue } from "@/lib/studio/content";
import { getReferenceStorage } from "@/lib/supabase/admin";

/**
 * Saves for editing the storefront in place: typing over a heading, swapping a
 * photo. Each call changes exactly one field.
 *
 * Every export checks the admin session itself. The document is read straight
 * from the database (not the shared cache) right before it is changed, so two
 * quick edits in a row never undo each other.
 */

export type InlineEditResult = { ok: true; message: string } | { ok: false; error: string };

const NOT_ADMIN: InlineEditResult = { ok: false, error: "Please sign in again." };
const PAGE_TEXT = CONTENT_KEYS.pageText;

/** The stored document for `key`, parsed with the storefront's own rules. */
async function readDocument(key: string): Promise<Record<string, unknown> | null> {
  const row = await getPrisma().site_content.findUnique({ where: { key }, select: { value: true } });
  const parsed = parseSiteContent(row ? [{ key, value: row.value }] : []);
  const value = readContentValue(parsed, key);
  return value && typeof value === "object" ? structuredClone(value as Record<string, unknown>) : null;
}

/** Re-parses and stores a document, so nothing unsafe or unknown is ever saved. */
async function storeDocument(key: string, value: Record<string, unknown>): Promise<InlineEditResult> {
  const normalised = readContentValue(parseSiteContent([{ key, value }]), key);
  const written = await writeContentDocument(key, normalised);
  if (!written.ok) return { ok: false, error: written.error ?? "That couldn’t be saved. Please try again." };
  invalidateSiteContent();
  return { ok: true, message: "Saved" };
}

/** One line of typed text: whitespace collapsed, trimmed, length-capped. */
function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim();
  return text.length <= PAGE_TEXT_MAX_LENGTH ? text : null;
}

/**
 * Sets one string field inside a content document.
 *
 * `field` is a dotted path (`headline`, `primaryCta.label`, `items.2.title`)
 * that must already hold a string: this can rewrite wording, never add fields or
 * turn a link into text.
 */
async function writeField(key: string, field: string, text: string): Promise<InlineEditResult> {
  const document = await readDocument(key);
  if (!document) return { ok: false, error: "That part of the page couldn’t be found. Reload and try again." };

  const segments = field.split(".");
  let cursor: unknown = document;
  for (const segment of segments.slice(0, -1)) {
    if (cursor === null || typeof cursor !== "object") return { ok: false, error: "That text can’t be changed here." };
    cursor = (cursor as Record<string, unknown>)[segment];
  }
  const last = segments[segments.length - 1];
  if (cursor === null || typeof cursor !== "object" || typeof (cursor as Record<string, unknown>)[last] !== "string") {
    return { ok: false, error: "That text can’t be changed here." };
  }
  if (!text) return { ok: false, error: "Type something first. To hide it, change the section instead." };
  // A line with {{email}}-style details fills them in automatically; typing over
  // it on the page would freeze today's details into the text.
  if (((cursor as Record<string, unknown>)[last] as string).includes("{{")) {
    return { ok: false, error: "This line fills in your contact details by itself. Change it in Website & settings on the dashboard." };
  }
  (cursor as Record<string, unknown>)[last] = text;
  return storeDocument(key, document);
}

/**
 * Saves text typed straight onto the page.
 *
 * - `key: "page.text"` with `field` set to a text id: the page's own wording.
 *   Saving it empty puts the original wording back.
 * - any other writable key: a string field in that document.
 */
export async function saveInlineText(input: { key: string; field: string; text: string }): Promise<InlineEditResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;
  const text = cleanText(input.text);
  if (text === null) return { ok: false, error: "That’s too long. Please shorten it." };
  if (typeof input.field !== "string" || input.field.length === 0 || input.field.length > 200) {
    return { ok: false, error: "That text can’t be changed here." };
  }

  if (input.key === PAGE_TEXT) {
    if (!isPageTextId(input.field)) return { ok: false, error: "That text can’t be changed here." };
    const document = (await readDocument(PAGE_TEXT)) ?? { texts: {}, images: {} };
    const texts = { ...(document.texts as Record<string, string>) };
    if (text) texts[input.field] = text;
    else delete texts[input.field];
    const result = await storeDocument(PAGE_TEXT, { ...document, texts });
    return result.ok && !text ? { ok: true, message: "Original wording restored" } : result;
  }

  if (!isWritableContentKey(input.key)) return { ok: false, error: "That text can’t be changed here." };
  return writeField(input.key, input.field, text);
}

/** Puts a page's original photo back. */
export async function resetPageImage(input: { id: string }): Promise<InlineEditResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;
  if (!isPageTextId(input.id)) return { ok: false, error: "That photo can’t be changed here." };
  return setPageImage(input.id, null);
}

/**
 * Points a page photo at a file the browser has just uploaded through
 * `prepareSiteImageUpload({ key: "page.text" })`.
 */
export async function finalizePageImage(input: { id: string; path: string }): Promise<InlineEditResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;
  if (!isPageTextId(input.id)) return { ok: false, error: "That photo can’t be changed here." };
  if (!isSiteAssetPath(input.path, PAGE_TEXT)) return { ok: false, error: "That upload isn’t valid. Please try again." };

  const { data: info, error } = await getReferenceStorage().from(SITE_IMAGE_BUCKET).info(input.path);
  if (error || !info) return { ok: false, error: "The upload didn’t finish. Please try again." };
  if (!ALLOWED_IMAGE_TYPES.includes(info.contentType as string)) return { ok: false, error: "Use a PNG, JPG, WebP, HEIC or GIF photo." };
  const size = info.size ?? 0;
  if (size <= 0 || size > MAX_IMAGE_BYTES) return { ok: false, error: "Photos must be 10 MB or smaller." };

  return setPageImage(input.id, input.path);
}

async function setPageImage(id: string, path: string | null): Promise<InlineEditResult> {
  const document = (await readDocument(PAGE_TEXT)) ?? { texts: {}, images: {} };
  const images = { ...(document.images as Record<string, string>) };
  const previous = images[id];
  if (path) images[id] = path;
  else delete images[id];

  const result = await storeDocument(PAGE_TEXT, { ...document, images });
  if (!result.ok) return result;

  // The old file is only removed once nothing points at it any more.
  if (previous && previous !== path && isSiteAssetPath(previous, PAGE_TEXT)) {
    await getReferenceStorage().from(SITE_IMAGE_BUCKET).remove([previous]);
  }
  return { ok: true, message: path ? "Photo updated" : "Original photo restored" };
}
