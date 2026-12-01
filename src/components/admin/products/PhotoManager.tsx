"use client";

import React, { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Star, Trash2 } from "lucide-react";

import { deleteStudioImage, reorderStudioImages } from "@/lib/admin/catalogue-actions";
import { cn } from "@/lib/utils";
import { PHOTO_ACCEPT, uploadSetPhoto } from "./upload";

export interface ManagedPhoto {
  id: string;
  url: string | null;
}

/**
 * The set's photos: add, put in order, choose the main one, remove.
 *
 * Each change saves straight away (there is nothing to "save" about a photo),
 * using the same ownership-checked actions as the on-page editor: every call
 * re-verifies that the photo belongs to this set before touching it. The first
 * photo is the main one, which is how the shop picks its cover.
 */
export function PhotoManager({
  productId,
  productName,
  photos,
  samplePhotoUrl,
}: {
  productId: string;
  productName: string;
  /** In display order; the first one is the main photo. */
  photos: ManagedPhoto[];
  /** The sample image the shop shows while there are no photos, if any. */
  samplePhotoUrl: string | null;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; message: string } | null>(null);

  // Optimistic order, tied to the server list it was made from.
  const serverKey = photos.map((photo) => photo.id).join(",");
  const [local, setLocal] = useState<{ base: string; ids: string[] } | null>(null);
  const order = local?.base === serverKey ? local.ids : photos.map((photo) => photo.id);
  const byId = new Map(photos.map((photo) => [photo.id, photo]));
  const working = pending || busy !== null;

  const applyOrder = (ids: string[]) => {
    setLocal({ base: serverKey, ids });
    setNotice(null);
    startTransition(async () => {
      const result = await reorderStudioImages({ productId, imageIds: ids });
      if (!result.ok) {
        setLocal(null);
        setNotice({ kind: "error", message: result.error });
      }
      router.refresh();
    });
  };

  const move = (id: string, to: number) => {
    const from = order.indexOf(id);
    if (from === -1 || to < 0 || to >= order.length || from === to) return;
    const next = [...order];
    next.splice(from, 1);
    next.splice(to, 0, id);
    applyOrder(next);
  };

  const remove = (id: string, index: number) => {
    if (!window.confirm(`Remove photo ${index + 1}? This can’t be undone.`)) return;
    setNotice(null);
    startTransition(async () => {
      const result = await deleteStudioImage({ productId, imageId: id });
      setNotice(result.ok ? { kind: "ok", message: "Photo removed." } : { kind: "error", message: result.error });
      router.refresh();
    });
  };

  const upload = async (files: FileList) => {
    setNotice(null);
    const list = Array.from(files);
    let done = 0;
    let lastError: string | null = null;
    for (const [index, file] of list.entries()) {
      setBusy(`Uploading ${index + 1} of ${list.length}…`);
      const result = await uploadSetPhoto(productId, file, productName);
      if (result.ok) done += 1;
      else lastError = result.error;
    }
    setBusy(null);
    setNotice(
      lastError
        ? { kind: "error", message: done > 0 ? `${done} added. ${lastError}` : lastError }
        : { kind: "ok", message: `${done} photo${done === 1 ? "" : "s"} added.` },
    );
    router.refresh();
  };

  return (
    <section className="flex flex-col gap-3" aria-labelledby="set-photos-heading">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2 id="set-photos-heading" className="text-base font-semibold text-foreground">
            Photos
          </h2>
          <p className="text-sm text-muted-foreground">
            The first photo is the main one. Changes to photos save straight away.
          </p>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={PHOTO_ACCEPT}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          if (event.target.files?.length) void upload(event.target.files);
          event.target.value = "";
        }}
      />

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {order.map((id, index) => {
          const photo = byId.get(id);
          if (!photo) return null;
          return (
            <li key={id} className="flex flex-col gap-1.5">
              <span
                className={cn(
                  "relative block aspect-[4/5] overflow-hidden rounded-2xl border bg-surface-subtle",
                  index === 0 ? "border-accent ring-2 ring-accent/25" : "border-border",
                )}
              >
                {photo.url && (
                  // eslint-disable-next-line @next/next/no-img-element -- external Storage URL
                  <img src={photo.url} alt={`${productName}, photo ${index + 1}`} className="h-full w-full object-cover" />
                )}
                {index === 0 && (
                  <span className="absolute bottom-2 left-2 rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
                    Main photo
                  </span>
                )}
              </span>
              <span className="flex items-center justify-between gap-1">
                <span className="flex items-center">
                  <button
                    type="button"
                    disabled={working || index === 0}
                    onClick={() => move(id, index - 1)}
                    aria-label={`Move photo ${index + 1} earlier`}
                    className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-subtle hover:text-foreground disabled:opacity-30"
                  >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={working || index === order.length - 1}
                    onClick={() => move(id, index + 1)}
                    aria-label={`Move photo ${index + 1} later`}
                    className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-subtle hover:text-foreground disabled:opacity-30"
                  >
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                </span>
                <span className="flex items-center">
                  {index !== 0 && (
                    <button
                      type="button"
                      disabled={working}
                      onClick={() => move(id, 0)}
                      aria-label={`Make photo ${index + 1} the main photo`}
                      title="Make main photo"
                      className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-accent-subtle hover:text-accent disabled:opacity-30"
                    >
                      <Star className="size-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={working}
                    onClick={() => remove(id, index)}
                    aria-label={`Remove photo ${index + 1}`}
                    title="Remove photo"
                    className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-danger-subtle hover:text-danger disabled:opacity-30"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </span>
              </span>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            disabled={working}
            onClick={() => inputRef.current?.click()}
            className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-surface px-3 text-center text-sm text-muted-foreground transition-colors hover:border-accent/60 hover:text-accent disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-6 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-6" aria-hidden="true" />}
            {busy ?? (order.length === 0 ? "Add photos" : "Add more")}
          </button>
        </li>
      </ul>

      {order.length === 0 && samplePhotoUrl && (
        <p className="flex items-center gap-3 rounded-2xl bg-surface-subtle/60 p-3 text-sm text-muted-foreground">
          {/* eslint-disable-next-line @next/next/no-img-element -- local sample image */}
          <img src={samplePhotoUrl} alt="" className="aspect-[4/5] w-10 shrink-0 rounded-lg object-cover" />
          Until you add your own, the shop shows this sample photo.
        </p>
      )}

      <p aria-live="polite" className={cn("text-sm", notice?.kind === "error" ? "text-danger" : "text-success")}>
        {notice?.message ?? ""}
      </p>
    </section>
  );
}
