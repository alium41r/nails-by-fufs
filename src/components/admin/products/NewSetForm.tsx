"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, X } from "lucide-react";

import { bulkUpdateProducts, createProduct } from "@/app/admin/catalogue-lifecycle-actions";
import { cn } from "@/lib/utils";
import {
  ChoiceChips,
  RupeeInput,
  SetField,
  Suggestions,
  setInputClass,
} from "./fields";
import { FINISH_SUGGESTIONS, SET_LENGTHS, SET_SHAPES, type SetLength } from "./set-options";
import { PHOTO_ACCEPT, uploadSetPhoto } from "./upload";

interface CollectionOption {
  id: string;
  title: string;
  isActive: boolean;
}

interface PickedPhoto {
  key: string;
  file: File;
  preview: string;
}

const MAX_PHOTOS = 8;
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * "Add a set" on one screen: photos, name, price, collection, shape, length,
 * finish and a short description, then either "Save & publish" or "Save as
 * hidden". The web address is made from the name on the server.
 *
 * Photos are chosen before the set exists, so they are held in the browser and
 * uploaded straight after the set is created; the set is only switched on once
 * its photos are in, so a half-finished set never flashes up in the shop.
 */
export function NewSetForm({ collections }: { collections: CollectionOption[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [collectionId, setCollectionId] = useState(
    () => collections.find((entry) => entry.isActive)?.id ?? collections[0]?.id ?? "",
  );
  const [shape, setShape] = useState<string>("Almond");
  const [length, setLength] = useState<SetLength>("Medium");
  const [finish, setFinish] = useState("");
  const [descriptor, setDescriptor] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Release the local previews when the form goes away.
  const photosRef = useRef<PickedPhoto[]>([]);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.preview)), []);

  const addFiles = (files: FileList) => {
    setError(null);
    const next: PickedPhoto[] = [];
    for (const file of Array.from(files)) {
      if (photos.length + next.length >= MAX_PHOTOS) break;
      if (file.size > MAX_BYTES) {
        setError(`“${file.name}” is bigger than 10 MB. Try a smaller photo.`);
        continue;
      }
      next.push({ key: `${file.name}-${file.size}-${Math.random()}`, file, preview: URL.createObjectURL(file) });
    }
    setPhotos((current) => [...current, ...next]);
  };

  const removePhoto = (key: string) =>
    setPhotos((current) => {
      const gone = current.find((photo) => photo.key === key);
      if (gone) URL.revokeObjectURL(gone.preview);
      return current.filter((photo) => photo.key !== key);
    });

  const makeMain = (key: string) =>
    setPhotos((current) => {
      const picked = current.find((photo) => photo.key === key);
      return picked ? [picked, ...current.filter((photo) => photo.key !== key)] : current;
    });

  const selectedCollection = collections.find((entry) => entry.id === collectionId);

  const submit = async (publish: boolean) => {
    setError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give the set a name first.");
      document.getElementById("new-set-name")?.focus();
      return;
    }
    if (publish && !collectionId) {
      setError("Choose a collection so the set can show in the shop — or save it as hidden for now.");
      document.getElementById("new-set-collection")?.focus();
      return;
    }

    setBusy("Saving the set…");
    const created = await createProduct({
      name: trimmed,
      collectionId: collectionId || null,
      price,
      shape,
      defaultLength: length,
      finish,
      descriptor,
    });
    if (!created.ok || !created.id) {
      setBusy(null);
      setError(created.ok ? "The set couldn’t be added. Please try again." : created.error);
      return;
    }
    const productId = created.id;

    let failed = 0;
    for (const [index, photo] of photos.entries()) {
      setBusy(`Uploading photo ${index + 1} of ${photos.length}…`);
      const result = await uploadSetPhoto(productId, photo.file, trimmed);
      if (!result.ok) failed += 1;
    }

    if (publish) {
      setBusy("Showing it in the shop…");
      await bulkUpdateProducts({ productIds: [productId], action: "activate" });
    }

    const search = new URLSearchParams({ added: publish ? "live" : "hidden" });
    if (failed > 0) search.set("photos_failed", String(failed));
    router.push(`/admin/products/${productId}?${search.toString()}`);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit(true);
      }}
      className="flex flex-col gap-8 pb-28 sm:pb-0"
      aria-busy={busy !== null}
    >
      {/* Photos */}
      <section className="flex flex-col gap-3" aria-labelledby="new-set-photos">
        <div className="flex flex-col gap-1">
          <h2 id="new-set-photos" className="text-base font-semibold text-foreground">
            Photos
          </h2>
          <p className="text-sm text-muted-foreground">
            The first photo is the one customers see first. Tap a photo to make it the main one.
          </p>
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
            if (event.target.files?.length) addFiles(event.target.files);
            event.target.value = "";
          }}
        />

        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
          {photos.map((photo, index) => (
            <li key={photo.key} className="relative">
              <button
                type="button"
                onClick={() => makeMain(photo.key)}
                aria-label={index === 0 ? `Main photo: ${photo.file.name}` : `Make ${photo.file.name} the main photo`}
                className={cn(
                  "relative block aspect-[4/5] w-full overflow-hidden rounded-2xl border bg-surface-subtle",
                  index === 0 ? "border-accent ring-2 ring-accent/30" : "border-border",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                <img src={photo.preview} alt="" className="h-full w-full object-cover" />
                {index === 0 && (
                  <span className="absolute bottom-2 left-2 rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
                    Main
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => removePhoto(photo.key)}
                aria-label={`Remove ${photo.file.name}`}
                className="absolute top-1.5 right-1.5 inline-flex size-8 items-center justify-center rounded-full bg-surface/90 text-foreground shadow-sm hover:text-danger"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
          {photos.length < MAX_PHOTOS && (
            <li>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-surface text-sm text-muted-foreground transition-colors hover:border-accent/60 hover:text-accent"
              >
                <ImagePlus className="size-6" aria-hidden="true" />
                {photos.length === 0 ? "Add photos" : "Add more"}
              </button>
            </li>
          )}
        </ul>
      </section>

      {/* Details */}
      <section className="flex flex-col gap-6" aria-label="Details">
        <SetField label="Name" htmlFor="new-set-name">
          <input
            id="new-set-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={200}
            required
            placeholder="e.g. Cherry Glaze"
            className={cn(setInputClass, "h-11")}
          />
        </SetField>

        <SetField
          label="Price"
          htmlFor="new-set-price"
          optional
          hint="In rupees. Leave it empty if you’d rather quote by message — customers can’t order it until it has a price."
        >
          <RupeeInput id="new-set-price" value={price} onChange={setPrice} />
        </SetField>

        <SetField
          label="Collection"
          htmlFor="new-set-collection"
          hint={
            selectedCollection && !selectedCollection.isActive
              ? "This collection is hidden right now, so the set won’t show in the shop until the collection does."
              : undefined
          }
        >
          <select
            id="new-set-collection"
            value={collectionId}
            onChange={(event) => setCollectionId(event.target.value)}
            className={cn(setInputClass, "h-11 cursor-pointer")}
          >
            {collections.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title}
                {entry.isActive ? "" : " (hidden)"}
              </option>
            ))}
            <option value="">No collection (won’t show in the shop)</option>
          </select>
        </SetField>

        <ChoiceChips label="Shape" options={SET_SHAPES} value={shape} onChange={setShape} />
        <ChoiceChips
          label="Length"
          options={SET_LENGTHS}
          value={length}
          onChange={(next) => setLength(next as SetLength)}
        />

        <SetField label="Finish" htmlFor="new-set-finish" optional>
          <input
            id="new-set-finish"
            value={finish}
            onChange={(event) => setFinish(event.target.value)}
            maxLength={80}
            placeholder="e.g. Glossy"
            className={cn(setInputClass, "h-11")}
          />
          <Suggestions label="Finish suggestions" options={FINISH_SUGGESTIONS} onPick={setFinish} />
        </SetField>

        <SetField
          label="Short description"
          htmlFor="new-set-descriptor"
          optional
          hint="One line shown under the name in the shop."
        >
          <textarea
            id="new-set-descriptor"
            value={descriptor}
            onChange={(event) => setDescriptor(event.target.value)}
            rows={2}
            maxLength={160}
            placeholder="e.g. Deep cherry gloss with a soft chrome edge"
            className={cn(setInputClass, "resize-y py-2.5 leading-relaxed")}
          />
        </SetField>
      </section>

      <p aria-live="polite" className="sr-only">
        {busy ?? ""}
      </p>
      {error && (
        <p role="alert" className="rounded-xl bg-danger-subtle p-3.5 text-sm text-danger">
          {error}
        </p>
      )}

      {/* Actions — pinned to the bottom of the screen on a phone. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex flex-col gap-2 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:static sm:flex-row sm:items-center sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <button
          type="submit"
          disabled={busy !== null}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {busy ?? "Save & publish"}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void submit(false)}
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-border bg-surface px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground/30 disabled:opacity-60"
        >
          Save as hidden
        </button>
      </div>
    </form>
  );
}
