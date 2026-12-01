"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ImagePlus, Loader2 } from "lucide-react";

import {
  finalizeStudioCoverUpload,
  prepareStudioCoverUpload,
  removeStudioCover,
  saveStudioCollection,
} from "@/lib/admin/catalogue-actions";
import type { StudioManagement } from "@/lib/admin/studio-management";
import { cn } from "@/lib/utils";
import { SetField, ToggleRow, setInputClass } from "./fields";
import { PHOTO_ACCEPT } from "./upload";

export interface EditableCollection {
  id: string;
  version: string;
  title: string;
  subtitle: string;
  description: string;
  tag: string | null;
  isActive: boolean;
  featured: boolean;
  coverUrl: string | null;
  hasCover: boolean;
  sampleCoverUrl: string | null;
}

interface Values {
  title: string;
  subtitle: string;
  description: string;
  isActive: boolean;
  featured: boolean;
}

const valuesFrom = (collection: EditableCollection): Values => ({
  title: collection.title,
  subtitle: collection.subtitle,
  description: collection.description,
  isActive: collection.isActive,
  featured: collection.featured,
});

/**
 * Edit a collection: name, short line, description, cover photo and the two
 * switches, with one Save button. The cover saves straight away. Every write is
 * version-guarded, so a change made elsewhere is never silently overwritten.
 */
export function EditCollectionForm({ collection, archived }: { collection: EditableCollection; archived: boolean }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<Values>(() => valuesFrom(collection));
  const [saved, setSaved] = useState<Values>(() => valuesFrom(collection));
  const [version, setVersion] = useState(collection.version);
  const [seenVersion, setSeenVersion] = useState(collection.version);
  const [saving, setSaving] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error" | "conflict"; message: string } | null>(null);
  const [coverNotice, setCoverNotice] = useState<{ kind: "ok" | "error"; message: string } | null>(null);

  // Adopt a server copy that moved on (archive/restore below) when nothing is typed.
  if (collection.version !== seenVersion) {
    setSeenVersion(collection.version);
    if (collection.version !== version && JSON.stringify(values) === JSON.stringify(saved)) {
      const fresh = valuesFrom(collection);
      setValues(fresh);
      setSaved(fresh);
      setVersion(collection.version);
    }
  }

  const dirty = JSON.stringify(values) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const adoptVersion = (state: StudioManagement | undefined) => {
    const stored = state?.collections.find((entry) => entry.id === collection.id);
    if (stored) {
      setVersion(stored.updatedAt);
      setSeenVersion(stored.updatedAt);
    }
  };

  const update = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setNotice(null);
  };

  const save = async () => {
    if (!values.title.trim()) {
      setNotice({ kind: "error", message: "Give the collection a name." });
      return;
    }
    setSaving(true);
    setNotice(null);
    const result = await saveStudioCollection({
      id: collection.id,
      expectedUpdatedAt: version,
      title: values.title,
      subtitle: values.subtitle,
      description: values.description,
      tag: collection.tag ?? "",
      isActive: values.isActive,
      featured: values.featured,
    });
    setSaving(false);
    if (result.ok) {
      adoptVersion(result.state);
      setSaved(values);
      setNotice({ kind: "ok", message: "Saved." });
      router.refresh();
      return;
    }
    setNotice({ kind: result.kind === "conflict" ? "conflict" : "error", message: result.error });
  };

  const uploadCover = async (file: File) => {
    setCoverBusy(true);
    setCoverNotice(null);
    try {
      const target = await prepareStudioCoverUpload({
        collectionId: collection.id,
        contentType: file.type,
        sizeBytes: file.size,
      });
      if (!target.ok) {
        setCoverNotice({ kind: "error", message: target.error });
        return;
      }
      const put = await fetch(target.signedUrl, {
        method: "PUT",
        headers: { "content-type": file.type, "x-upsert": "false" },
        body: file,
      });
      if (!put.ok) {
        setCoverNotice({ kind: "error", message: "The photo didn’t upload. Please try again." });
        return;
      }
      const result = await finalizeStudioCoverUpload({
        collectionId: collection.id,
        path: target.path,
        expectedUpdatedAt: version,
      });
      if (!result.ok) {
        setCoverNotice({ kind: "error", message: result.error });
        return;
      }
      adoptVersion(result.state);
      setCoverNotice({ kind: "ok", message: "Cover photo updated." });
      router.refresh();
    } catch {
      setCoverNotice({ kind: "error", message: "The photo couldn’t be uploaded. Check your connection and try again." });
    } finally {
      setCoverBusy(false);
    }
  };

  const clearCover = async () => {
    if (!window.confirm("Remove the cover photo?")) return;
    setCoverBusy(true);
    setCoverNotice(null);
    const result = await removeStudioCover({ collectionId: collection.id, expectedUpdatedAt: version });
    setCoverBusy(false);
    if (!result.ok) {
      setCoverNotice({ kind: "error", message: result.error });
      return;
    }
    adoptVersion(result.state);
    setCoverNotice({ kind: "ok", message: "Cover photo removed." });
    router.refresh();
  };

  const shownCover = collection.coverUrl ?? collection.sampleCoverUrl;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3" aria-labelledby="cover-heading">
        <div className="flex flex-col gap-1">
          <h2 id="cover-heading" className="text-base font-semibold text-foreground">
            Cover photo
          </h2>
          <p className="text-sm text-muted-foreground">Shown on the collections page. Saves straight away.</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={PHOTO_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void uploadCover(file);
            event.target.value = "";
          }}
        />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span className="relative aspect-[3/2] w-full max-w-xs shrink-0 overflow-hidden rounded-2xl border border-border bg-surface-subtle">
            {shownCover && (
              // eslint-disable-next-line @next/next/no-img-element -- Storage / local sample URL
              <img src={shownCover} alt="" className="h-full w-full object-cover" />
            )}
            {!collection.hasCover && shownCover && (
              <span className="absolute right-2 bottom-2 left-2 rounded-full bg-surface/90 px-2 py-1 text-center text-[11px] text-muted-foreground">
                Sample photo
              </span>
            )}
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={coverBusy}
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-surface px-5 text-sm font-medium text-foreground hover:border-accent/60 disabled:opacity-60"
            >
              {coverBusy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ImagePlus className="size-4" aria-hidden="true" />}
              {collection.hasCover ? "Change photo" : "Add a photo"}
            </button>
            {collection.hasCover && (
              <button
                type="button"
                disabled={coverBusy}
                onClick={() => void clearCover()}
                className="min-h-11 rounded-full px-4 text-sm text-muted-foreground hover:text-danger disabled:opacity-60"
              >
                Remove
              </button>
            )}
          </div>
        </div>
        <p aria-live="polite" className={cn("text-sm", coverNotice?.kind === "error" ? "text-danger" : "text-success")}>
          {coverNotice?.message ?? ""}
        </p>
      </section>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        className="flex flex-col gap-6"
      >
        <h2 className="text-base font-semibold text-foreground">Details</h2>
        <SetField label="Name" htmlFor="collection-title">
          <input
            id="collection-title"
            value={values.title}
            onChange={(event) => update("title", event.target.value)}
            required
            maxLength={200}
            className={cn(setInputClass, "h-11")}
          />
        </SetField>
        <SetField label="Short line" htmlFor="collection-subtitle" optional hint="Shown under the name.">
          <input
            id="collection-subtitle"
            value={values.subtitle}
            onChange={(event) => update("subtitle", event.target.value)}
            maxLength={160}
            className={cn(setInputClass, "h-11")}
          />
        </SetField>
        <SetField label="Description" htmlFor="collection-description" optional>
          <textarea
            id="collection-description"
            value={values.description}
            onChange={(event) => update("description", event.target.value)}
            rows={4}
            className={cn(setInputClass, "resize-y py-2.5 leading-relaxed")}
          />
        </SetField>

        <div className="flex flex-col gap-3">
          <ToggleRow
            id="collection-active"
            label="Show in shop"
            description={
              archived
                ? "This collection is archived. Bring it back below before showing it."
                : "When off, this collection and the sets in it are hidden from customers."
            }
            checked={values.isActive}
            onChange={(next) => update("isActive", next)}
          />
          <ToggleRow
            id="collection-featured"
            label="Show on homepage"
            description="Features this collection on the homepage."
            checked={values.featured}
            onChange={(next) => update("featured", next)}
          />
        </div>

        <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
          <button
            type="submit"
            disabled={saving || !dirty}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-8 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50 sm:flex-none"
          >
            {saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {saving ? "Saving…" : "Save"}
          </button>
          {dirty && !saving && (
            <button
              type="button"
              onClick={() => {
                setValues(saved);
                setNotice(null);
              }}
              className="min-h-11 rounded-full px-4 text-sm text-muted-foreground hover:text-foreground"
            >
              Undo changes
            </button>
          )}
          <p
            aria-live="polite"
            className={cn(
              "flex min-w-0 items-center gap-1.5 text-sm",
              notice?.kind === "ok" ? "text-success" : notice ? "text-danger" : "text-muted-foreground",
            )}
          >
            {notice?.kind === "ok" && <Check className="size-4" aria-hidden="true" />}
            {notice ? notice.message : dirty ? "Unsaved changes" : ""}
          </p>
          {notice?.kind === "conflict" && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-11 rounded-full border border-border px-4 text-sm text-foreground"
            >
              Reload
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
