"use client";

import React, { useEffect, useRef, useState } from "react";
import type { CatalogueCollection } from "@/lib/catalogue";
import type { StudioCollectionManagement } from "@/lib/admin/studio-management";
import { useStudio } from "@/lib/studio/hooks";
import { useStudioManagement } from "@/lib/studio/management";
import { revokeBlobUrl, validateImageFile } from "@/lib/studio/derive";
import type { CollectionDraft } from "@/lib/studio/types";
import {
  StudioField,
  StudioInput,
  StudioSwitch,
  StudioTextArea,
} from "./fields";
import { Check, RotateCcw, Upload, Trash2, Image as ImageIcon } from "lucide-react";
import Image from "next/image";

interface CollectionEditorProps {
  /**
   * The authoritative management record, which is the only source that carries
   * the real `is_active`, `featured` and display order for a collection.
   */
  management: StudioCollectionManagement;
  /** The same record projected into the customer-facing shape. */
  collection: CatalogueCollection;
  focusField?: string;
  onClose: () => void;
}

export function CollectionEditor({
  management,
  collection,
  focusField,
  onClose,
}: CollectionEditorProps) {
  const { state, patchCollection } = useStudio();
  const { saveCollection, rebaseCollection, uploadCover, removeCover } = useStudioManagement();
  const draft = state.collectionDrafts[collection.slug] || {};

  const [title, setTitle] = useState(draft.title ?? management.title);
  const [subtitle, setSubtitle] = useState(draft.subtitle ?? management.subtitle);
  const [description, setDescription] = useState(draft.description ?? management.description);
  const [tag, setTag] = useState(draft.tag ?? management.tag ?? "");
  const [isActive, setIsActive] = useState(draft.isActive ?? management.isActive);
  const [featured, setFeatured] = useState(draft.featured ?? management.featured);
  /**
   * A file picked from disk is uploaded straight to Storage and the collection is
   * repointed at the persisted URL. The local object URL below exists only for
   * the moment between the pick and the upload finishing, and is released as soon
   * as the real URL arrives.
   */
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [isCoverBusy, setIsCoverBusy] = useState(false);

  /** The persisted cover, falling back to the visitor projection before the
   *  management projection has loaded. */
  const persistedCoverUrl = draft.coverImageUrl ?? management.coverImageUrl ?? collection.coverImageUrl;

  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);
  /** The object URL currently shown, tracked so it can always be released. */
  const coverPreviewRef = useRef<string | null>(null);

  /** Replaces the local preview, releasing the object URL it supersedes. */
  const setCoverPreview = (url: string | null) => {
    if (coverPreviewRef.current && coverPreviewRef.current !== url) {
      revokeBlobUrl(coverPreviewRef.current);
    }
    coverPreviewRef.current = url;
    setCoverPreviewUrl(url);
  };

  // Release the final local preview when the editor unmounts.
  useEffect(() => {
    return () => {
      revokeBlobUrl(coverPreviewRef.current);
      coverPreviewRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (focusField) {
      const el = document.getElementById(`studio-col-${focusField}`);
      if (el) el.focus();
    }
  }, [focusField]);

  /**
   * Uploads a cover picked from disk.
   *
   * A local preview is shown while the file is in flight, then released the
   * moment the real Storage URL comes back — so what the owner ends up looking at
   * is the persisted object, not a blob that dies with the document.
   */
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setErrorMessage(validation.error || "Invalid image file");
      return;
    }

    setErrorMessage(null);
    setSavedBanner(null);
    setCoverPreview(URL.createObjectURL(file));
    setIsCoverBusy(true);

    try {
      const result = await uploadCover(management.id, file);
      if (!result.success) {
        setErrorMessage(result.message ?? "The cover could not be uploaded.");
        setCoverPreview(null);
        return;
      }
      setCoverPreview(null);
      showBanner("Cover uploaded and saved.");
    } finally {
      setIsCoverBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemoveCover = async () => {
    setErrorMessage(null);
    setIsCoverBusy(true);
    try {
      const result = await removeCover(management.id);
      if (!result.success) {
        setErrorMessage(result.message ?? "The cover could not be removed.");
        return;
      }
      setCoverPreview(null);
      showBanner("Cover removed.");
    } finally {
      setIsCoverBusy(false);
    }
  };

  /**
   * Persists the text fields through the management provider.
   *
   * The cover is not part of this payload: it is already saved by its own upload
   * action, and re-sending it would let a stale editor resurrect a cover the
   * owner just deleted.
   */
  const handleSave = async () => {
    setErrorMessage(null);

    if (!title.trim()) {
      setErrorMessage("Give the collection a name before saving.");
      return;
    }

    const updatedDraft: CollectionDraft = {
      title: title.trim(),
      subtitle: subtitle.trim(),
      description: description.trim(),
      tag: tag.trim(),
      isActive,
      featured,
    };

    setIsSaving(true);
    patchCollection(collection.slug, updatedDraft);

    try {
      const result = await saveCollection(management.id, updatedDraft);
      if (result.success) {
        showBanner("Saved. Customers now see this version.");
        return;
      }
      setErrorMessage(result.message ?? "That didn’t save. Please try again.");
      if (result.conflict) syncFormFromServer();
    } finally {
      setIsSaving(false);
    }
  };

  /** Re-reads every field from the current authoritative record. */
  const syncFormFromServer = () => {
    setTitle(management.title);
    setSubtitle(management.subtitle);
    setDescription(management.description);
    setTag(management.tag ?? "");
    setIsActive(management.isActive);
    setFeatured(management.featured);
  };

  /** Discards local edits and returns to the latest saved values. */
  const handleRevert = () => {
    rebaseCollection(management.id);
    setCoverPreview(null);
    syncFormFromServer();
    setErrorMessage(null);
    showBanner("Changes undone.", 3000);
  };

  const showBanner = (message: string, ms = 4000) => {
    setSavedBanner(message);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setSavedBanner(null), ms);
  };

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-5">
      {/* Header */}
      <div className="flex flex-col gap-0.5">
        <span className="eyebrow text-accent">Edit collection</span>
        <h2 className="line-clamp-1 font-display text-2xl font-light text-foreground">
          {title || collection.title}
        </h2>
      </div>

      {savedBanner && (
        <div role="status" className="flex items-center gap-2 rounded-xl bg-success-subtle p-3 text-[13px] text-success animate-fade">
          <Check className="size-4 shrink-0" aria-hidden="true" />
          <span>{savedBanner}</span>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="rounded-xl bg-danger-subtle p-3 text-[13px] text-danger">
          {errorMessage}
        </div>
      )}

      <div className="flex flex-col gap-4">
        {/* Title */}
        <StudioField label="Name" htmlFor="studio-col-title">
          <StudioInput
            id="studio-col-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Core Edit"
          />
        </StudioField>

        {/* Subtitle */}
        <StudioField label="Short line" htmlFor="studio-col-subtitle" hint="Shown under the name">
          <StudioInput
            id="studio-col-subtitle"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="e.g. Essential Studio Silhouettes"
          />
        </StudioField>

        {/* Tag */}
        <StudioField label="Small label" htmlFor="studio-col-tag" hint="Optional, shown above the name">
          <StudioInput
            id="studio-col-tag"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="e.g. New season"
          />
        </StudioField>

        {/* Description */}
        <StudioField label="Description" htmlFor="studio-col-description">
          <StudioTextArea
            id="studio-col-description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="A few words about this collection"
          />
        </StudioField>

        {/* Cover Image */}
        <StudioField label="Cover photo" hint="Saves straight away">
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface-subtle/30 p-3">
            {coverPreviewUrl ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-surface-subtle">
                <Image
                  src={coverPreviewUrl}
                  alt={`${title} cover preview`}
                  fill
                  className="object-cover"
                  unoptimized
                />
                <div className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-stone-900/80 p-1 backdrop-blur-xs">
                  <button
                    type="button"
                    onClick={() => {
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                        fileInputRef.current.click();
                      }
                    }}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-stone-200 transition-colors hover:text-white"
                    title="Replace image"
                    aria-label="Replace cover image"
                  >
                    <Upload className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveCover}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-rose-300 transition-colors hover:text-rose-100"
                    title="Remove cover image"
                    aria-label="Remove cover image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : persistedCoverUrl ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-surface-subtle">
                <Image
                  src={persistedCoverUrl}
                  alt={title}
                  fill
                  className="object-cover"
                  unoptimized
                />
                <div className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-stone-900/80 p-1 backdrop-blur-xs">
                  <button
                    type="button"
                    onClick={() => {
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                        fileInputRef.current.click();
                      }
                    }}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-stone-200 transition-colors hover:text-white"
                    title="Replace image"
                    aria-label="Replace cover image"
                  >
                    <Upload className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveCover}
                    className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-rose-300 transition-colors hover:text-rose-100"
                    title="Remove cover image"
                    aria-label="Remove cover image"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                    fileInputRef.current.click();
                  }
                }}
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background p-6 text-center transition-colors hover:border-accent"
              >
                <ImageIcon className="w-6 h-6 text-muted-foreground" />
                <span className="text-[13px] font-medium text-foreground">Choose a cover photo</span>
                <span className="text-xs text-muted-foreground">A photo up to 10 MB</span>
              </div>
            )}

            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              aria-label="Choose a cover image"
              onChange={handleImageFileChange}
            />

            {isCoverBusy && (
              <span role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Upload className="w-3 h-3 shrink-0 animate-pulse" />
                <span>Uploading photo…</span>
              </span>
            )}

          </div>
        </StudioField>

        {/* Visibility Switches */}
        <div className="flex flex-col gap-2 pt-2 border-t border-border">
          <StudioSwitch
            id="studio-col-active"
            label="Show in shop"
            description="When off, this collection and the sets in it are hidden from customers."
            checked={isActive}
            onChange={setIsActive}
          />
          <StudioSwitch
            id="studio-col-featured"
            label="Show on homepage"
            description="Features this collection on the homepage."
            checked={featured}
            onChange={setFeatured}
          />
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 mt-1 flex items-center justify-between gap-2 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5">
        <button
          type="button"
          onClick={handleRevert}
          className="touch-target inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Undo changes
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            className="touch-target inline-flex items-center justify-center rounded-full px-3 py-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
          >
            Close
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-foreground px-6 text-[13px] font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isSaving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
