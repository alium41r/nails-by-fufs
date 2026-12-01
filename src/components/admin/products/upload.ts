"use client";

import {
  finalizeStudioImageUpload,
  prepareStudioImageUpload,
} from "@/lib/admin/catalogue-actions";

export const PHOTO_ACCEPT = "image/png,image/jpeg,image/webp,image/heic,image/gif";

/**
 * Uploads one photo of a set.
 *
 * The same flow everywhere a set photo is added: an admin-only action mints a
 * short-lived signed URL for a path it generates under the set's own folder,
 * the browser PUTs the file straight to Storage, and the photo row is only
 * written once the server has checked the stored object's real type and size.
 */
export async function uploadSetPhoto(
  productId: string,
  file: File,
  altText: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const target = await prepareStudioImageUpload({
      productId,
      contentType: file.type,
      sizeBytes: file.size,
    });
    if (!target.ok) return { ok: false, error: target.error };

    const put = await fetch(target.signedUrl, {
      method: "PUT",
      headers: { "content-type": file.type, "x-upsert": "false" },
      body: file,
    });
    if (!put.ok) return { ok: false, error: `“${file.name}” didn’t upload. Please try again.` };

    const finalized = await finalizeStudioImageUpload({ productId, path: target.path, altText });
    if (!finalized.ok) return { ok: false, error: finalized.error };
    return { ok: true };
  } catch {
    return { ok: false, error: "The photo couldn’t be uploaded. Check your connection and try again." };
  }
}
