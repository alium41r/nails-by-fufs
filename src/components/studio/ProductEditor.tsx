"use client";

import React, { useEffect, useRef, useState } from "react";
import type { CatalogueProduct } from "@/lib/catalogue";
import type { StudioProductManagement } from "@/lib/admin/studio-management";
import { parsePrice } from "@/lib/studio/derive";
import { useStudio } from "@/lib/studio/hooks";
import { useStudioManagement } from "@/lib/studio/management";
import type { ProductDraft } from "@/lib/studio/types";
import {
  StudioField,
  StudioInput,
  StudioSelect,
  StudioSwitch,
  StudioTextArea,
} from "./fields";
import {
  FINISH_SUGGESTIONS,
  SET_LENGTHS,
  TAG_SUGGESTIONS,
  cleanRupees,
  rupeesFromMinor,
  shapeOptions,
} from "@/components/admin/products/set-options";
import { Check, RotateCcw, AlertTriangle, Images } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductEditorProps {
  /**
   * The authoritative management record. Every field the editor shows comes from
   * here, which is the only source carrying the real `is_active`, `featured`,
   * display order and minor-unit price.
   */
  management: StudioProductManagement;
  /** The same record projected into the customer-facing shape, so a draft can be
   *  merged onto it exactly as the storefront renders it. */
  product: CatalogueProduct;
  focusField?: string;
  onClose: () => void;
}

/**
 * Requested focus targets that are not simple `id` lookups: the quick chips on
 * the product page ask for `length`, `active` and `featured`, which map to the
 * element that owns the control.
 */
const FOCUS_FIELD_TARGETS: Record<string, string> = {
  length: "studio-length-group",
  active: "studio-field-active",
  featured: "studio-field-featured",
};

export function ProductEditor({
  management,
  product,
  focusField,
  onClose,
}: ProductEditorProps) {
  const { state, patchProduct, openImageManager } = useStudio();
  const { saveProduct, rebaseProduct } = useStudioManagement();
  const draft = state.productDrafts[product.id] || {};

  /**
   * The saved price, in minor units. Taken from the management record rather
   * than parsed back out of a formatted price string, so pre-filling and
   * reverting cannot lose precision.
   */
  const basePrice = {
    priceMinor: management.priceMinor,
    amount: rupeesFromMinor(management.priceMinor),
  };
  const initialPriceStr =
    draft.priceMinor !== undefined
      ? draft.priceMinor === null
        ? ""
        : rupeesFromMinor(draft.priceMinor)
      : basePrice.amount;

  // Form states initialized from draft or base product
  const [name, setName] = useState(draft.name ?? product.name);
  const [descriptor, setDescriptor] = useState(draft.descriptor ?? product.descriptor);
  const [description, setDescription] = useState(draft.description ?? product.description);
  const [priceStr, setPriceStr] = useState(initialPriceStr);
  const [shape, setShape] = useState(draft.shape ?? product.shape ?? "Almond");
  const [length, setLength] = useState<"Short" | "Medium" | "Long">(
    draft.length ?? product.length ?? "Medium"
  );
  const [finish, setFinish] = useState(draft.finish ?? product.finish ?? "High Gloss");
  const [tag, setTag] = useState(draft.tag ?? product.tag ?? "");
  const [includedStr, setIncludedStr] = useState(
    (draft.included ?? product.included ?? []).join("\n")
  );
  const [isActive, setIsActive] = useState(draft.isActive ?? management.isActive);
  const [featured, setFeatured] = useState(draft.featured ?? management.featured);

  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const showBanner = (message: string, ms = 4000) => {
    setSavedBanner(message);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setSavedBanner(null), ms);
  };

  // Move focus to the field a Studio edit chip asked for.
  useEffect(() => {
    if (!focusField) return;
    const targetId = FOCUS_FIELD_TARGETS[focusField] ?? `studio-field-${focusField}`;
    const el = document.getElementById(targetId);
    if (!el) return;
    el.focus();
    el.scrollIntoView({ block: "nearest" });
  }, [focusField]);

  /**
   * Persists through the management provider.
   *
   * The provider owns what happens next: on success it adopts the server's
   * projection and clears this draft, so the storefront switches from the local
   * overlay to database values; on failure or a concurrent change it keeps the
   * draft so nothing the owner typed is lost.
   */
  const handleSaveDraft = async () => {
    const trimmedName = name.trim();
    setErrorMessage(null);

    if (!trimmedName) {
      setErrorMessage("Give the set a name before saving.");
      return;
    }

    const parsed = parsePrice(priceStr);
    const updatedDraft: ProductDraft = {
      name: trimmedName,
      descriptor: descriptor.trim(),
      description: description.trim(),
      priceMinor: parsed.priceMinor,
      shape: shape.trim(),
      length,
      finish: finish.trim(),
      tag: tag.trim(),
      included: includedStr
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      isActive,
      featured,
    };

    setIsSaving(true);
    // Optimistic local overlay first, so the storefront behind the drawer
    // reflects the edit while the request is in flight.
    patchProduct(product.id, updatedDraft);

    try {
      const result = await saveProduct(product.id, updatedDraft);

      if (result.success) {
        showBanner("Saved. Customers now see this version.");
        return;
      }

      setErrorMessage(result.message ?? "That didn’t save. Please try again.");
      if (result.conflict) {
        // Keep the draft, but re-read the fields so the owner can see what the
        // record looks like now and retry deliberately.
        syncFormFromServer();
      }
    } finally {
      setIsSaving(false);
    }
  };

  /** Re-reads every field from the current authoritative record. */
  const syncFormFromServer = () => {
    setName(management.name);
    setDescriptor(management.descriptor);
    setDescription(management.description);
    setPriceStr(rupeesFromMinor(management.priceMinor));
    setShape(management.shape);
    setLength(management.defaultLength);
    setFinish(management.finish);
    setTag(management.tag ?? "");
    setIncludedStr(management.included.join("\n"));
    setIsActive(management.isActive);
    setFeatured(management.featured);
  };

  /**
   * Discards local edits.
   *
   * The draft is cleared first so the editor is no longer the source of the
   * values, then the form is refilled from the management record — which is the
   * latest state the server reported, including anything another tab changed.
   */
  const handleRevert = () => {
    rebaseProduct(product.id);
    syncFormFromServer();
    setErrorMessage(null);
    showBanner("Changes undone.", 3000);
  };

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="eyebrow text-accent">Edit set</span>
          <h2 className="line-clamp-1 font-display text-2xl font-light text-foreground">
            {name || product.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => openImageManager(product.id)}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface-subtle/60 px-3.5 text-[13px] text-foreground transition-colors hover:border-accent/60"
        >
          <Images className="size-4 text-accent" aria-hidden="true" />
          Photos
        </button>
      </div>

      {savedBanner && (
        <div role="status" className="flex items-center gap-2 rounded-xl bg-success-subtle p-3 text-[13px] text-success animate-fade">
          <Check className="size-4 shrink-0" aria-hidden="true" />
          <span>{savedBanner}</span>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="flex items-start gap-2 rounded-xl bg-danger-subtle p-3 text-[13px] text-danger">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <StudioField label="Name" htmlFor="studio-field-name">
          <StudioInput
            id="studio-field-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Cherry Glaze"
          />
        </StudioField>

        <StudioField label="Price" htmlFor="studio-field-price" hint="In rupees">
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground">
              Rs
            </span>
            <StudioInput
              id="studio-field-price"
              inputMode="decimal"
              autoComplete="off"
              value={priceStr}
              onChange={(e) => setPriceStr(cleanRupees(e.target.value))}
              placeholder="4500"
              className="pl-10"
            />
          </div>
        </StudioField>
        {!priceStr && (
          <p className="-mt-2 text-xs leading-relaxed text-muted-foreground">
            Without a price, customers can see this set but can’t order it.
          </p>
        )}

        <StudioField
          label="Short description"
          htmlFor="studio-field-descriptor"
          hint="One line under the name"
        >
          <StudioInput
            id="studio-field-descriptor"
            value={descriptor}
            onChange={(e) => setDescriptor(e.target.value)}
            placeholder="e.g. Deep cherry gloss with a soft chrome edge"
          />
        </StudioField>

        <StudioField label="More about this set" htmlFor="studio-field-description">
          <StudioTextArea
            id="studio-field-description"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </StudioField>

        <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
          <StudioField label="Shape" htmlFor="studio-field-shape">
            <StudioSelect id="studio-field-shape" value={shape} onChange={(e) => setShape(e.target.value)}>
              {shapeOptions(shape).map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </StudioSelect>
          </StudioField>

          <StudioField label="Length" htmlFor="studio-length-group">
            <div
              id="studio-length-group"
              tabIndex={-1}
              role="radiogroup"
              aria-label="Length"
              className="grid grid-cols-3 gap-1 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              {SET_LENGTHS.map((l) => (
                <button
                  key={l}
                  type="button"
                  role="radio"
                  aria-checked={length === l}
                  onClick={() => setLength(l)}
                  className={cn(
                    "h-10 cursor-pointer rounded-full border text-xs transition-colors",
                    length === l
                      ? "border-accent bg-accent-subtle font-medium text-accent"
                      : "border-border bg-background text-foreground hover:border-accent/50",
                  )}
                >
                  {l}
                </button>
              ))}
            </div>
          </StudioField>
        </div>

        <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2">
          <StudioField label="Finish" htmlFor="studio-field-finish">
            <StudioInput
              id="studio-field-finish"
              list="finish-datalist"
              value={finish}
              onChange={(e) => setFinish(e.target.value)}
              placeholder="e.g. Glossy"
            />
            <datalist id="finish-datalist">
              {FINISH_SUGGESTIONS.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
          </StudioField>

          <StudioField label="Badge" htmlFor="studio-field-tag" hint="Optional, e.g. “New”">
            <StudioInput
              id="studio-field-tag"
              list="tag-datalist"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
            />
            <datalist id="tag-datalist">
              {TAG_SUGGESTIONS.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </StudioField>
        </div>

        <StudioField label="What’s in the box" htmlFor="studio-field-included" hint="One thing per line">
          <StudioTextArea
            id="studio-field-included"
            rows={4}
            value={includedStr}
            onChange={(e) => setIncludedStr(e.target.value)}
            placeholder={"10 press-on nails\nNail glue and prep pad\nMini file"}
          />
        </StudioField>

        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <StudioSwitch
            id="studio-field-active"
            label="Show in shop"
            description="When off, customers can’t see or order this set."
            checked={isActive}
            onChange={setIsActive}
          />
          <StudioSwitch
            id="studio-field-featured"
            label="Show on homepage"
            description="Puts this set in the homepage picks."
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
            onClick={handleSaveDraft}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-foreground px-6 text-[13px] font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isSaving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
