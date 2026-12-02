"use client";

import React, { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, RotateCcw } from "lucide-react";

import { finalizePageImage, resetPageImage, saveInlineText, type InlineEditResult } from "@/app/admin/inline-edit-actions";
import { ImagePlaceholder, type ImagePlaceholderProps } from "@/components/media/ImagePlaceholder";
import type { PageTextContent } from "@/lib/site-content-schema";
import { saveStatus } from "@/lib/studio/save-status";
import { useStudioStore } from "@/lib/studio/store";
import { cn } from "@/lib/utils";

/**
 * Editing the storefront in place.
 *
 * In Studio Mode every piece of wording wrapped in `PageText` (or a
 * `StudioContent` that points at one text field) can be clicked and typed over
 * right where it sits, and every `PageImage` gets a "Change photo" button. A
 * change saves the moment the owner clicks away or presses Enter.
 *
 * For everyone else these render exactly the wording or photo, with no extra
 * elements and no editing code paths.
 */

const EMPTY: PageTextContent = { texts: {}, images: {} };
const PageContentContext = createContext<PageTextContent>(EMPTY);

/** Mounted once by `Shell`, with the owner's saved wording and photos. */
export function PageContentProvider({ value, children }: { value: PageTextContent; children: React.ReactNode }) {
  return <PageContentContext.Provider value={value}>{children}</PageContentContext.Provider>;
}

/** True only for a signed-in admin in Studio Mode, and not while previewing. */
export function useIsEditing(): boolean {
  const state = useStudioStore();
  return state.isActive && !state.isPreviewMode;
}

type TextElement = "span" | "div" | "p" | "h1" | "h2" | "h3" | "h4" | "strong" | "li" | "dt" | "dd" | "figcaption" | "label" | "small";

/* -------------------------------------------------------------------------- */
/* Typing on the page                                                          */
/* -------------------------------------------------------------------------- */

let plaintextOnly: boolean | null = null;
function supportsPlaintextOnly(): boolean {
  if (plaintextOnly !== null) return plaintextOnly;
  try {
    const probe = document.createElement("div");
    probe.contentEditable = "plaintext-only";
    plaintextOnly = probe.contentEditable === "plaintext-only";
  } catch {
    plaintextOnly = false;
  }
  return plaintextOnly;
}

const collapse = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * One piece of wording the owner can click and type over.
 *
 * The element's text is managed by hand rather than by React, because the
 * browser rewrites a content-editable element's insides while typing and React
 * must never try to reconcile them.
 */
export function InlineTextEditor({
  value,
  fallback,
  label,
  as: Element = "span",
  className,
  onSave,
}: {
  value: string;
  /** Shown again when the owner clears the text and the original comes back. */
  fallback?: string;
  label: string;
  as?: TextElement;
  className?: string;
  onSave: (text: string) => Promise<InlineEditResult>;
}) {
  const router = useRouter();
  const ref = useRef<HTMLElement>(null);
  const saved = useRef(value);
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.contentEditable = supportsPlaintextOnly() ? "plaintext-only" : "true";
  }, []);

  useLayoutEffect(() => {
    const element = ref.current;
    saved.current = value;
    if (element && document.activeElement !== element) element.textContent = value;
  }, [value]);

  const commit = async () => {
    const element = ref.current;
    if (!element) return;
    const text = collapse(element.textContent ?? "");
    if (text === collapse(saved.current)) {
      element.textContent = saved.current;
      return;
    }

    setSaving(true);
    saveStatus.start();
    let result: InlineEditResult;
    try {
      result = await onSave(text);
    } catch {
      result = { ok: false, error: "That didn’t save. Check your connection and try again." };
    }
    setSaving(false);
    saveStatus.finish(result);

    if (!result.ok) {
      element.textContent = saved.current;
      return;
    }
    const shown = text || fallback || saved.current;
    saved.current = shown;
    if (document.activeElement !== element) element.textContent = shown;
    router.refresh();
  };

  return (
    <Element
      ref={ref as never}
      role="textbox"
      aria-label={`Edit ${label}`}
      aria-busy={saving || undefined}
      tabIndex={0}
      spellCheck
      suppressContentEditableWarning
      data-studio-label={label}
      className={cn("studio-inline-text", saving && "opacity-60", className)}
      onClick={(event: React.MouseEvent) => {
        // Inside a link or button, a click means "edit this", not "go there".
        event.preventDefault();
        event.stopPropagation();
      }}
      onKeyDown={(event: React.KeyboardEvent<HTMLElement>) => {
        event.stopPropagation();
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        } else if (event.key === "Escape") {
          event.preventDefault();
          event.currentTarget.textContent = saved.current;
          event.currentTarget.blur();
        }
      }}
      onKeyUp={(event: React.KeyboardEvent) => event.stopPropagation()}
      onPaste={(event: React.ClipboardEvent) => {
        event.preventDefault();
        const text = event.clipboardData.getData("text/plain").replace(/\s+/g, " ");
        document.execCommand("insertText", false, text);
      }}
      onDrop={(event: React.DragEvent) => event.preventDefault()}
      onBlur={() => void commit()}
    />
  );
}

/**
 * Fixed wording on a page, editable in place.
 *
 *     <PageText id="about.story.title" as="h2" className="…">Our story</PageText>
 *
 * `id` must stay the same forever once shipped: it is what the owner's saved
 * wording is filed under. The children are the original wording.
 */
export function PageText({
  id,
  children,
  as,
  className,
  label,
}: {
  id: string;
  children: string;
  as?: TextElement;
  className?: string;
  label?: string;
}) {
  const { texts } = useContext(PageContentContext);
  const editing = useIsEditing();
  const text = texts[id] ?? children;

  if (!editing) {
    if (!as && className === undefined) return <>{text}</>;
    const Element = as ?? "span";
    return <Element className={className}>{text}</Element>;
  }

  return (
    <InlineTextEditor
      value={text}
      fallback={children}
      label={label ?? "text"}
      as={as}
      className={className}
      onSave={(next) => saveInlineText({ key: "page.text", field: id, text: next })}
    />
  );
}

/** The owner's wording for `id`, for places that need a plain string. */
export function usePageText(id: string, fallback: string): string {
  return useContext(PageContentContext).texts[id] ?? fallback;
}

/* -------------------------------------------------------------------------- */
/* Photos                                                                      */
/* -------------------------------------------------------------------------- */

function siteAssetUrl(path: string): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base ? `${base.replace(/\/$/, "")}/storage/v1/object/public/site-assets/${path}` : null;
}

/**
 * A fixed photo on a page, replaceable in place.
 *
 * Takes the same props as `ImagePlaceholder`; `src` is the original photo.
 */
export function PageImage({ id, src, ...props }: ImagePlaceholderProps & { id: string }) {
  const { images } = useContext(PageContentContext);
  const editing = useIsEditing();
  const path = images[id];
  const url = (path && siteAssetUrl(path)) || src;
  const image = <ImagePlaceholder src={url} {...props} />;

  if (!editing) return image;
  return (
    <div className="relative">
      {image}
      <PhotoControl id={id} replaced={Boolean(path)} />
    </div>
  );
}

const PHOTO_TYPES = "image/png,image/jpeg,image/webp,image/heic,image/gif";

function PhotoControl({ id, replaced }: { id: string; replaced: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<InlineEditResult>) => {
    setBusy(true);
    saveStatus.start();
    let result: InlineEditResult;
    try {
      result = await work();
    } catch {
      result = { ok: false, error: "The photo didn’t save. Please try again." };
    }
    saveStatus.finish(result);
    setBusy(false);
    if (result.ok) router.refresh();
  };

  const upload = (file: File) =>
    run(async () => {
      const { prepareSiteImageUpload } = await import("@/app/admin/content-actions");
      const prepared = await prepareSiteImageUpload({ key: "page.text", contentType: file.type, sizeBytes: file.size });
      if (!prepared.ok) return { ok: false, error: prepared.error };
      const put = await fetch(prepared.signedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type, "x-upsert": "false" },
        body: file,
      });
      if (!put.ok) return { ok: false, error: "The photo didn’t upload. Please try again." };
      return finalizePageImage({ id, path: prepared.path });
    });

  return (
    <div className="absolute inset-x-2 bottom-2 z-30 flex flex-wrap items-center justify-center gap-2">
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES}
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void upload(file);
        }}
      />
      <StudioPhotoButton busy={busy} onClick={() => input.current?.click()}>
        {busy ? "Saving…" : "Change photo"}
      </StudioPhotoButton>
      {replaced && !busy && (
        <StudioPhotoButton subtle onClick={() => void run(() => resetPageImage({ id }))}>
          Use original
        </StudioPhotoButton>
      )}
    </div>
  );
}

/** The dark pill button every on-page photo control uses. */
export function StudioPhotoButton({
  children,
  onClick,
  busy = false,
  subtle = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  busy?: boolean;
  subtle?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={busy}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick();
      }}
      className={cn(
        "inline-flex min-h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium shadow-lift backdrop-blur-sm transition-colors disabled:opacity-70",
        subtle
          ? "border-white/20 bg-stone-950/70 text-stone-100 hover:bg-stone-950/90"
          : "border-stone-800 bg-stone-950/90 text-white hover:bg-stone-900",
      )}
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : subtle ? (
        <RotateCcw className="size-4" aria-hidden="true" />
      ) : (
        <ImagePlus className="size-4 text-accent" aria-hidden="true" />
      )}
      {children}
    </button>
  );
}
