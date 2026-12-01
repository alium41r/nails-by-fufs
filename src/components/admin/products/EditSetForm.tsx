"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";

import { saveStudioProduct } from "@/lib/admin/catalogue-actions";
import { cn } from "@/lib/utils";
import {
  ChoiceChips,
  RupeeInput,
  SetField,
  Suggestions,
  ToggleRow,
  setInputClass,
} from "./fields";
import {
  FINISH_SUGGESTIONS,
  SET_LENGTHS,
  TAG_SUGGESTIONS,
  isSetLength,
  rupeesFromMinor,
  shapeOptions,
  type SetLength,
} from "./set-options";

export interface EditableSet {
  id: string;
  /** The concurrency token (`updated_at` at full precision). */
  version: string;
  name: string;
  descriptor: string;
  description: string;
  priceMinor: number | null;
  collectionId: string | null;
  shape: string;
  defaultLength: string;
  finish: string;
  tag: string | null;
  included: string[];
  isActive: boolean;
  featured: boolean;
}

interface Values {
  name: string;
  descriptor: string;
  description: string;
  price: string;
  collectionId: string;
  shape: string;
  length: SetLength;
  finish: string;
  tag: string;
  included: string;
  isActive: boolean;
  featured: boolean;
}

function valuesFrom(set: EditableSet): Values {
  return {
    name: set.name,
    descriptor: set.descriptor,
    description: set.description,
    price: rupeesFromMinor(set.priceMinor),
    collectionId: set.collectionId ?? "",
    shape: set.shape,
    length: isSetLength(set.defaultLength) ? set.defaultLength : "Medium",
    finish: set.finish,
    tag: set.tag ?? "",
    included: set.included.join("\n"),
    isActive: set.isActive,
    featured: set.featured,
  };
}

/**
 * Edit a set: one form, one Save button.
 *
 * Saves through `saveStudioProduct`, the same version-guarded write the on-page
 * editor uses, so both surfaces apply the same rules and neither can silently
 * overwrite a change made in the other: if the set changed elsewhere since this
 * screen loaded, the save is refused and the owner is asked to reload.
 */
export function EditSetForm({
  set,
  collections,
  archived,
}: {
  set: EditableSet;
  collections: { id: string; title: string; isActive: boolean; archived: boolean }[];
  archived: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(() => valuesFrom(set));
  const [saved, setSaved] = useState<Values>(() => valuesFrom(set));
  const [version, setVersion] = useState(set.version);
  const [seenVersion, setSeenVersion] = useState(set.version);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error" | "conflict"; message: string } | null>(null);

  /*
   * The server copy moved on without this form saving it — e.g. the set was
   * archived or restored below. Adopt it when nothing is typed; otherwise keep
   * the typing and let the version check report the conflict on save.
   */
  if (set.version !== seenVersion) {
    setSeenVersion(set.version);
    if (set.version !== version && JSON.stringify(values) === JSON.stringify(saved)) {
      const fresh = valuesFrom(set);
      setValues(fresh);
      setSaved(fresh);
      setVersion(set.version);
    }
  }

  const dirty = JSON.stringify(values) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    setNotice(null);
  };

  const save = async () => {
    if (!values.name.trim()) {
      setNotice({ kind: "error", message: "Give the set a name." });
      document.getElementById("set-name")?.focus();
      return;
    }
    setSaving(true);
    setNotice(null);
    const result = await saveStudioProduct({
      id: set.id,
      expectedUpdatedAt: version,
      name: values.name,
      descriptor: values.descriptor,
      description: values.description,
      price: values.price,
      shape: values.shape,
      defaultLength: values.length,
      finish: values.finish,
      tag: values.tag,
      included: values.included,
      isActive: values.isActive,
      featured: values.featured,
      collectionId: values.collectionId || null,
    });
    setSaving(false);

    if (result.ok) {
      const stored = result.state.products.find((product) => product.id === set.id);
      if (stored) {
        setVersion(stored.updatedAt);
        setSeenVersion(stored.updatedAt);
      }
      setSaved(values);
      setNotice({ kind: "ok", message: "Saved." });
      router.refresh();
      return;
    }
    setNotice({ kind: result.kind === "conflict" ? "conflict" : "error", message: result.error });
  };

  const selectedCollection = collections.find((entry) => entry.id === values.collectionId);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="flex flex-col gap-8"
    >
      <section className="flex flex-col gap-6" aria-labelledby="set-details-heading">
        <h2 id="set-details-heading" className="text-base font-semibold text-foreground">
          Details
        </h2>

        <SetField label="Name" htmlFor="set-name">
          <input
            id="set-name"
            value={values.name}
            onChange={(event) => update("name", event.target.value)}
            maxLength={200}
            required
            className={cn(setInputClass, "h-11")}
          />
        </SetField>

        <SetField
          label="Price"
          htmlFor="set-price"
          optional
          hint="In rupees. Without a price, customers can see the set but can’t order it."
        >
          <RupeeInput id="set-price" value={values.price} onChange={(next) => update("price", next)} />
        </SetField>

        <SetField
          label="Collection"
          htmlFor="set-collection"
          hint={
            !values.collectionId
              ? "Sets need a collection to show in the shop."
              : selectedCollection && !selectedCollection.isActive
                ? "This collection is hidden, so the set won’t show in the shop until the collection does."
                : undefined
          }
        >
          <select
            id="set-collection"
            value={values.collectionId}
            onChange={(event) => update("collectionId", event.target.value)}
            className={cn(setInputClass, "h-11 cursor-pointer")}
          >
            {collections.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title}
                {entry.archived ? " (archived)" : entry.isActive ? "" : " (hidden)"}
              </option>
            ))}
            <option value="">No collection (won’t show in the shop)</option>
          </select>
        </SetField>

        <ChoiceChips
          label="Shape"
          options={shapeOptions(set.shape)}
          value={values.shape}
          onChange={(next) => update("shape", next)}
        />
        <ChoiceChips
          label="Length"
          options={SET_LENGTHS}
          value={values.length}
          onChange={(next) => update("length", next as SetLength)}
        />

        <SetField label="Finish" htmlFor="set-finish" optional>
          <input
            id="set-finish"
            value={values.finish}
            onChange={(event) => update("finish", event.target.value)}
            maxLength={80}
            placeholder="e.g. Glossy"
            className={cn(setInputClass, "h-11")}
          />
          <Suggestions label="Finish suggestions" options={FINISH_SUGGESTIONS} onPick={(next) => update("finish", next)} />
        </SetField>

        <SetField
          label="Short description"
          htmlFor="set-descriptor"
          optional
          hint="One line shown under the name in the shop."
        >
          <textarea
            id="set-descriptor"
            value={values.descriptor}
            onChange={(event) => update("descriptor", event.target.value)}
            rows={2}
            maxLength={160}
            className={cn(setInputClass, "resize-y py-2.5 leading-relaxed")}
          />
        </SetField>

        <SetField label="More about this set" htmlFor="set-description" optional hint="Shown on the set’s own page.">
          <textarea
            id="set-description"
            value={values.description}
            onChange={(event) => update("description", event.target.value)}
            rows={4}
            className={cn(setInputClass, "resize-y py-2.5 leading-relaxed")}
          />
        </SetField>

        <SetField label="What’s in the box" htmlFor="set-included" optional hint="One thing per line.">
          <textarea
            id="set-included"
            value={values.included}
            onChange={(event) => update("included", event.target.value)}
            rows={4}
            placeholder={"10 press-on nails\nNail glue and prep pad\nMini file"}
            className={cn(setInputClass, "resize-y py-2.5 leading-relaxed")}
          />
        </SetField>

        <SetField label="Badge" htmlFor="set-tag" optional hint="A small word on the photo, like “New”.">
          <input
            id="set-tag"
            value={values.tag}
            onChange={(event) => update("tag", event.target.value)}
            maxLength={60}
            className={cn(setInputClass, "h-11 max-w-xs")}
          />
          <Suggestions label="Badge suggestions" options={TAG_SUGGESTIONS} onPick={(next) => update("tag", next)} />
        </SetField>
      </section>

      <section className="flex flex-col gap-3" aria-label="Where it shows">
        <ToggleRow
          id="set-active"
          label="Show in shop"
          description={
            archived
              ? "This set is archived. Bring it back below before showing it."
              : "When off, customers can’t see or order this set."
          }
          checked={values.isActive}
          onChange={(next) => update("isActive", next)}
        />
        <ToggleRow
          id="set-featured"
          label="Show on homepage"
          description="Puts this set in the homepage picks."
          checked={values.featured}
          onChange={(next) => update("featured", next)}
        />
      </section>

      {/* One Save button, pinned to the bottom of the screen. */}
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
            className="min-h-11 rounded-full px-4 text-sm text-muted-foreground transition-colors hover:text-foreground"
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
            className="min-h-11 rounded-full border border-border px-4 text-sm text-foreground hover:border-foreground/30"
          >
            Reload
          </button>
        )}
      </div>
    </form>
  );
}
