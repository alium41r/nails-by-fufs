"use client";

import React, { useRef, useState } from "react";

import { useStudio } from "@/lib/studio/hooks";
import { cn } from "@/lib/utils";
import { StudioPhotoButton } from "./InlineEdit";

/**
 * Upload / replace / remove control for an owner-managed storefront image slot.
 *
 * ## Why this is a control and not a wrapper
 *
 * The eight homepage image slots are positioned by the layouts around them — the
 * hero's is inside a `max-w-md lg:max-w-none` column, the gallery's are grid
 * cells with their own aspect ratio. Wrapping a slot in an extra element to hang
 * an affordance on it would change that layout, so the affordance is instead
 * rendered *inside* the existing frame as an absolutely-positioned overlay. The
 * slot's own markup is untouched.
 *
 * ## Visibility
 *
 * Renders `null` unless Studio Mode is active and not in preview, so a customer
 * never receives the control, the handler or any trace of it.
 *
 * Uploads follow the same pattern as product photography: a short-lived signed
 * upload URL is minted server-side for a server-chosen path, the browser PUTs
 * the file straight to Storage, and only then is the object confirmed and the
 * content document updated. The browser never chooses a path.
 */
export interface StudioImageSlotProps {
  /** The `site_content` key that owns this slot. */
  contentKey: string;
  /** Field prefix inside that document, e.g. `imagePath`. */
  pathField?: string;
  /** Human label used on the control and in errors. */
  label: string;
  className?: string;
}

export function StudioImageControl({
  contentKey,
  pathField = "imagePath",
  label,
  className,
}: StudioImageSlotProps) {
  const { isEditing } = useStudio();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isEditing) return null;

  const upload = async (file: File, mode: "set" | "clear") => {
    setBusy(true);
    setError(null);
    try {
      const { prepareSiteImageUpload, finalizeSiteImageUpload, clearSiteImage } = await import(
        "@/app/admin/content-actions"
      );

      if (mode === "clear") {
        const result = await clearSiteImage({ key: contentKey, pathField });
        if (!result.ok) setError(result.error ?? "That couldn’t be removed. Please try again.");
        else window.location.reload();
        return;
      }

      const prepared = await prepareSiteImageUpload({
        key: contentKey,
        contentType: file.type,
        sizeBytes: file.size,
      });
      if (!prepared.ok) {
        setError(prepared.error);
        return;
      }

      const put = await fetch(prepared.signedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type, "x-upsert": "false" },
        body: file,
      });
      if (!put.ok) {
        setError("The photo didn’t upload. Please try again.");
        return;
      }

      const finalized = await finalizeSiteImageUpload({
        key: contentKey,
        pathField,
        path: prepared.path,
      });
      if (!finalized.ok) {
        setError(finalized.error);
        return;
      }

      // A content document change is a server render (the image path is read on
      // the server), so the page is refreshed rather than patched locally. That
      // also keeps Studio Mode's draft model — which exists for catalogue fields
      // — from having to mirror image state it does not own.
      window.location.reload();
    } catch {
      setError("The photo didn’t upload. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="group" aria-label={`Change the ${label}`} className={cn("absolute inset-x-2 bottom-2 z-30 flex flex-wrap items-center justify-center gap-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/heic,image/gif"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void upload(file, "set");
        }}
      />
      <StudioPhotoButton busy={busy} onClick={() => inputRef.current?.click()}>
        {busy ? "Saving…" : "Change photo"}
      </StudioPhotoButton>
      {!busy && (
        <StudioPhotoButton subtle onClick={() => void upload(new File([], "clear"), "clear")}>
          Use original
        </StudioPhotoButton>
      )}
      {error && (
        <span
          role="status"
          className="basis-full rounded-xl border border-rose-800/60 bg-rose-950/90 px-3 py-1.5 text-center text-xs text-rose-100"
        >
          {error}
        </span>
      )}
    </div>
  );
}
