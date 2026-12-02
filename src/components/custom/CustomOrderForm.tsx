"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, Check, Ruler } from "lucide-react";

import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Button } from "@/components/ui/Button";
import { ReferenceUploader } from "@/components/custom/ReferenceUploader";
import { NextSteps } from "@/components/submission/NextSteps";
import {
  AVAILABLE_LENGTHS,
  AVAILABLE_SHAPES,
  AVAILABLE_SIZING_OPTIONS,
  BUDGET_OPTIONS,
  COLOUR_CHIPS,
  CUSTOM_DRAFT_KEY,
  INITIAL_CUSTOM_ORDER_STATE,
  customRequestWhatsAppMessage,
  fitProfileMeasurements,
  hasListItem,
  parseCustomOrderDraft,
  toggleListItem,
  type CustomOrderDraft,
  type CustomOrderFormState,
  type UploadedReferenceImage,
} from "@/data/custom-order";
import {
  earliestNeededBy,
  FIELD_LIMITS,
  validateCustomOrderInput,
} from "@/lib/custom-order-validation";
import { STANDARD_SIZES, SIZE_LABELS } from "@/lib/fit-profile";
import { useFitProfile } from "@/lib/use-fit-profile";
import { firstName, shortReference } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import {
  prepareReferenceUploads,
  submitCustomOrderRequest,
  type ReferenceUploadTarget,
} from "@/app/custom/actions";
import { PageText } from "@/components/studio/InlineEdit";

type Step = 0 | 1 | 2;

const STEPS = [
  { title: "Your idea", short: "Idea" },
  { title: "Shape, length & fit", short: "Fit" },
  { title: "Your details & date", short: "Details" },
] as const;

/** Which fields each step owns, so server errors land on the right step. */
const STEP_FIELDS: string[][] = [
  ["conceptDescription", "colorPalette"],
  ["shape", "length", "sizingPreference", "standardSize", "customMeasurements"],
  ["name", "email", "whatsapp", "instagram", "eventDate", "budgetGuidance", "additionalNotes"],
];

/** The element to focus for each field when it has an error. */
const FIELD_IDS: Record<string, string> = {
  conceptDescription: "custom-concept",
  colorPalette: "custom-colours",
  shape: "custom-shape",
  length: "custom-length",
  sizingPreference: "custom-sizing",
  standardSize: "custom-size",
  customMeasurements: "custom-measurements",
  name: "custom-name",
  email: "custom-email",
  whatsapp: "custom-whatsapp",
  instagram: "custom-instagram",
  eventDate: "custom-date",
  budgetGuidance: "custom-budget",
  additionalNotes: "custom-notes",
};

const IDEA_PLACEHOLDER = [
  "For example:",
  "• Milky pink with tiny gold stars, for my nikkah",
  "• Black French tips with a thin chrome line",
  "• Match the red of my outfit (photo attached)",
].join("\n");

interface SubmittedRequest {
  token: string;
  reference: string;
  referenceCount: number;
}

export interface CustomOrderFormProps {
  /** The studio's WhatsApp number, for the "Send on WhatsApp" hand-off. */
  whatsapp?: string | null;
  /** Shown above the form, hidden once the request is sent. */
  intro?: React.ReactNode;
}

function readDraft(): CustomOrderDraft | null {
  try {
    const raw = window.sessionStorage.getItem(CUSTOM_DRAFT_KEY);
    return raw ? parseCustomOrderDraft(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeDraft(draft: CustomOrderDraft | null) {
  try {
    if (draft) window.sessionStorage.setItem(CUSTOM_DRAFT_KEY, JSON.stringify(draft));
    else window.sessionStorage.removeItem(CUSTOM_DRAFT_KEY);
  } catch {
    // Storage unavailable (private mode): the form still works, it just won't survive a reload.
  }
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/* -------------------------------------------------------------------------- */
/* Shape silhouettes                                                           */
/* -------------------------------------------------------------------------- */

const SHAPE_PATHS: Record<string, string> = {
  almond: "M5 44V20C5 10 9.5 3.5 12 2c2.5 1.5 7 8 7 18v24z",
  "short-square": "M5 44V20c0-1.7 1.3-3 3-3h8c1.7 0 3 1.3 3 3v24z",
  oval: "M5 44V14C5 6.5 8 3 12 3s7 3.5 7 11v30z",
  stiletto: "M5 44V24C5 14 10 6 12 0c2 6 7 14 7 24v20z",
  coffin: "M5 44V18L8.5 3.5h7L19 18v26z",
};

function ShapeIcon({ shape }: { shape: string }) {
  return (
    <svg viewBox="0 0 24 46" className="h-12 w-6" aria-hidden="true">
      <path
        d={SHAPE_PATHS[shape] ?? SHAPE_PATHS.oval}
        className="fill-accent-subtle stroke-current"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <path d="M7 40c1.5-1.2 3.2-1.8 5-1.8s3.5.6 5 1.8" fill="none" className="stroke-current opacity-40" strokeWidth={1.2} strokeLinecap="round" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Small building blocks                                                       */
/* -------------------------------------------------------------------------- */

function FieldLabel({ id, children, optional }: { id?: string; children: React.ReactNode; optional?: boolean }) {
  return (
    <span id={id} className="text-sm font-medium text-foreground">
      {children}
      {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
    </span>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-danger">
      {message}
    </p>
  );
}

function Chip({
  selected,
  onClick,
  children,
  role,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  role?: "radio";
  className?: string;
}) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={role === "radio" ? selected : undefined}
      aria-pressed={role === "radio" ? undefined : selected}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-4 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/20",
        selected
          ? "border-accent bg-accent-subtle text-accent"
          : "border-border bg-surface text-foreground hover:border-accent/60",
        className,
      )}
    >
      {selected && role !== "radio" && <Check className="size-3.5" aria-hidden="true" />}
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* The form                                                                    */
/* -------------------------------------------------------------------------- */

export function CustomOrderForm({ whatsapp = null, intro }: CustomOrderFormProps) {
  const [form, setForm] = useState<CustomOrderFormState>(INITIAL_CUSTOM_ORDER_STATE);
  const [step, setStep] = useState<Step>(0);
  const [images, setImages] = useState<UploadedReferenceImage[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [useSavedFit, setUseSavedFit] = useState<boolean | null>(null);
  const [lostPhotos, setLostPhotos] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedRequest | null>(null);

  const { profile } = useFitProfile();
  const usingSavedFit = Boolean(profile) && useSavedFit !== false;
  const savedFitText = profile ? fitProfileMeasurements(profile) : "";

  const topRef = useRef<HTMLDivElement>(null);
  const focusHeadingOnStep = useRef(false);
  const draftReady = useRef(false);
  const submissionTokenRef = useRef<string | null>(null);
  // Upload targets are minted once by the server for the current selection. A
  // retry reuses them, so files that already uploaded are not sent again and a
  // double submission resolves to the same request row.
  const uploadSessionRef = useRef<{
    token: string;
    targets: ReferenceUploadTarget[];
    uploaded: Set<string>;
  } | null>(null);

  // Keep the in-progress request (never the photos) for this tab, so a trip to
  // Find my size — or an accidental reload — doesn't lose anything. Declared
  // before the restore effect so the very first run cannot overwrite the draft.
  useEffect(() => {
    if (!draftReady.current || submitted) return;
    writeDraft({ form, step, useSavedFit, photoCount: images.length || lostPhotos });
  }, [form, step, useSavedFit, images.length, lostPhotos, submitted]);

  useEffect(() => {
    const draft = readDraft();
    if (draft) {
      /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from sessionStorage after hydration */
      setForm(draft.form);
      setStep(draft.step);
      setUseSavedFit(draft.useSavedFit);
      setLostPhotos(draft.photoCount);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    draftReady.current = true;
  }, []);

  // Focus the new step's heading after the customer moves between steps.
  useEffect(() => {
    if (!focusHeadingOnStep.current) return;
    focusHeadingOnStep.current = false;
    document.getElementById(`custom-step-${step}-heading`)?.focus({ preventScroll: true });
    topRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }, [step]);

  const update = (field: keyof CustomOrderFormState, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next[field];
        return next;
      });
    }
  };

  const chooseSizing = (id: CustomOrderFormState["sizingPreference"]) => {
    setForm((previous) => ({ ...previous, sizingPreference: id }));
    setErrors((previous) => {
      const next = { ...previous };
      delete next.sizingPreference;
      delete next.standardSize;
      delete next.customMeasurements;
      return next;
    });
  };

  /** The values that are actually sent: a saved fit profile wins until "Change". */
  const payload = (): Record<string, unknown> => ({
    ...form,
    ...(usingSavedFit
      ? { sizingPreference: "custom_measurements", standardSize: "", customMeasurements: savedFitText }
      : {}),
  });

  /** Runs the server's own rules and keeps the errors that belong to `upTo` steps. */
  const validateSteps = (upTo: Step): Record<string, string> => {
    const values = payload();
    const result = validateCustomOrderInput(values);
    const all = result.ok ? {} : result.errors;
    const fields = STEP_FIELDS.slice(0, upTo + 1).flat();
    const found: Record<string, string> = {};
    for (const field of fields) if (all[field]) found[field] = all[field];

    // Stricter than the server on purpose: "I'll measure" with nothing typed
    // would leave the studio without a size.
    if (
      upTo >= 1 &&
      !usingSavedFit &&
      values.sizingPreference === "custom_measurements" &&
      !String(values.customMeasurements ?? "").trim()
    ) {
      found.customMeasurements = "Add your widths, or measure with Find my size.";
    }
    return found;
  };

  const stepOf = (field: string): Step => {
    const index = STEP_FIELDS.findIndex((fields) => fields.includes(field));
    return (index < 0 ? 2 : index) as Step;
  };

  const focusField = (field: string) => {
    const id = FIELD_IDS[field];
    // Wait a frame so a step that was just revealed is focusable.
    requestAnimationFrame(() => {
      const element = id ? document.getElementById(id) : null;
      element?.focus();
      element?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
    });
  };

  const showErrors = (found: Record<string, string>) => {
    setErrors(found);
    const first = Object.keys(found).sort((a, b) => stepOf(a) - stepOf(b))[0];
    if (!first) return;
    const target = stepOf(first);
    if (target !== step) setStep(target);
    focusField(first);
  };

  const goTo = (next: Step) => {
    if (next === step) return;
    setSubmitError(null);
    focusHeadingOnStep.current = true;
    setStep(next);
  };

  const handleContinue = () => {
    const found = validateSteps(step);
    if (Object.keys(found).length > 0) {
      showErrors(found);
      return;
    }
    setErrors({});
    goTo((step + 1) as Step);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    if (step < 2) {
      handleContinue();
      return;
    }

    const found = validateSteps(2);
    if (Object.keys(found).length > 0) {
      showErrors(found);
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      submissionTokenRef.current ??= crypto.randomUUID();
      let submissionToken = submissionTokenRef.current;

      if (images.length > 0) {
        const files = images.map((image) => image.file).filter((file): file is File => Boolean(file));
        if (files.length !== images.length) {
          setSubmitError("One of your photos is no longer available. Please add it again.");
          return;
        }

        if (!uploadSessionRef.current) {
          const prepared = await prepareReferenceUploads(
            files.map((file) => ({ filename: file.name, contentType: file.type, sizeBytes: file.size })),
          );
          if (!prepared.ok) {
            setSubmitError(prepared.error);
            return;
          }
          uploadSessionRef.current = {
            token: prepared.submissionToken,
            targets: prepared.targets,
            uploaded: new Set<string>(),
          };
        }

        const session = uploadSessionRef.current;
        let failed = 0;
        for (const [index, file] of files.entries()) {
          const target = session.targets[index];
          if (!target || session.uploaded.has(target.path)) continue;
          try {
            // Direct browser → Storage upload with the short-lived signed URL;
            // the image body never passes through the Next.js server.
            const response = await fetch(target.signedUrl, {
              method: "PUT",
              headers: { "content-type": file.type, "x-upsert": "false" },
              body: file,
            });
            if (response.ok) session.uploaded.add(target.path);
            else failed += 1;
          } catch {
            failed += 1;
          }
        }

        if (failed > 0 && session.uploaded.size === 0) {
          setSubmitError("We couldn't upload your photos. Please check your connection and try again.");
          return;
        }
        submissionToken = session.token;
      }

      const result = await submitCustomOrderRequest({ ...payload(), submissionToken });

      if (!result.ok) {
        const { form: formError, ...fieldErrors } = result.errors;
        setSubmitError(formError ?? "Please check the highlighted answers and try again.");
        if (Object.keys(fieldErrors).length > 0) showErrors(fieldErrors);
        return;
      }

      writeDraft(null);
      setSubmitted({
        token: result.submissionToken,
        reference: shortReference(result.requestId),
        referenceCount: result.referenceCount,
      });
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    } catch {
      setSubmitError("Something went wrong sending your request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImagesChange = (next: UploadedReferenceImage[]) => {
    setImages(next);
    if (next.length > 0) setLostPhotos(0);
    // Changing the selection invalidates the scoped upload targets.
    uploadSessionRef.current = null;
  };

  const shapeName = AVAILABLE_SHAPES.find((shape) => shape.id === form.shape)?.name ?? form.shape;
  const lengthName = AVAILABLE_LENGTHS.find((length) => length.id === form.length)?.name ?? form.length;
  const sizeSummary = usingSavedFit
    ? `Saved size${profile && profile.recommended !== "custom" ? ` (${SIZE_LABELS[profile.recommended]})` : ""}`
    : form.sizingPreference === "standard"
      ? `Size ${form.standardSize}`
      : form.sizingPreference === "custom_measurements"
        ? "My measurements"
        : form.sizingPreference === "kit_first"
          ? "Sizing kit first"
          : "Not chosen yet";

  /* ------------------------------------------------------------------------ */
  /* Sent                                                                     */
  /* ------------------------------------------------------------------------ */

  if (submitted) {
    return (
      <NextSteps
        kind="custom"
        token={submitted.token}
        reference={submitted.reference}
        summary={`Custom set · ${shapeName}, ${lengthName.toLowerCase()}`}
        title={`Thank you, ${firstName(form.name)}`}
        message={
          <><PageText id="custom.done.text" label="Thank-you message">
            Your idea is with Fufs. She&apos;ll reply with a design and a quote on WhatsApp, Instagram or email.
            No payment is taken now.
          </PageText></>
        }
        whatsapp={whatsapp}
        whatsappMessage={customRequestWhatsAppMessage(submitted.reference, form.conceptDescription)}
        secondaryHref="/shop"
        secondaryLabel="Browse ready-made sets"
      >
        <dl className="grid w-full grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Shape & length</dt>
            <dd className="text-foreground">{shapeName}, {lengthName.toLowerCase()}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Size</dt>
            <dd className="text-foreground">{sizeSummary}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Photos</dt>
            <dd className="text-foreground">
              {submitted.referenceCount === 0 ? "None" : `${submitted.referenceCount} attached`}
            </dd>
          </div>
          {form.eventDate && (
            <div>
              <dt className="text-muted-foreground">Needed by</dt>
              <dd className="text-foreground">{formatPickedDate(form.eventDate)}</dd>
            </div>
          )}
        </dl>
      </NextSteps>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* The three steps                                                          */
  /* ------------------------------------------------------------------------ */

  const headingProps = (index: Step) => ({
    tabIndex: -1,
    id: `custom-step-${index}-heading`,
    className:
      "font-display text-3xl font-light tracking-tight text-foreground text-balance focus:outline-none sm:text-4xl",
  });

  const minDate = earliestNeededBy();

  return (
    <div className="flex flex-col gap-10 sm:gap-14">
      {intro}

      <div ref={topRef} className="mx-auto w-full max-w-2xl scroll-mt-24">
        {/* Progress */}
        <nav aria-label="Request progress" className="mb-8">
          <ol className="grid grid-cols-3 gap-2">
            {STEPS.map((item, index) => {
              const state = index < step ? "done" : index === step ? "current" : "todo";
              const canJump = index < step && !isSubmitting;
              const content = (
                <>
                  <span
                    className={cn(
                      "h-1 w-full rounded-full transition-colors duration-300",
                      state === "todo" ? "bg-border" : "bg-accent",
                    )}
                    aria-hidden="true"
                  />
                  <span className="flex items-center gap-1.5 text-xs sm:text-sm">
                    <span
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold",
                        state === "done" && "bg-accent text-accent-foreground",
                        state === "current" && "border border-accent text-accent",
                        state === "todo" && "border border-border text-muted-foreground",
                      )}
                      aria-hidden="true"
                    >
                      {state === "done" ? <Check className="size-3" /> : index + 1}
                    </span>
                    <span className={cn(state === "todo" ? "text-muted-foreground" : "text-foreground", "truncate")}>
                      <span className="sm:hidden">{item.short}</span>
                      <span className="hidden sm:inline">{item.title}</span>
                    </span>
                    <span className="sr-only">
                      {state === "done" ? " (done)" : state === "current" ? " (current step)" : ""}
                    </span>
                  </span>
                </>
              );
              return (
                <li key={item.title} aria-current={state === "current" ? "step" : undefined}>
                  {canJump ? (
                    <button
                      type="button"
                      onClick={() => goTo(index as Step)}
                      className="flex min-h-11 w-full flex-col items-start gap-2 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      aria-label={`Back to step ${index + 1}: ${item.title}`}
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="flex min-h-11 w-full flex-col items-start gap-2">{content}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
          {/* ── Step 1: Your idea ─────────────────────────────────────── */}
          <section hidden={step !== 0} aria-labelledby="custom-step-0-heading" className="flex flex-col gap-7 animate-fade">
            <header className="flex flex-col gap-2">
              <span className="eyebrow text-accent">Step 1 of 3</span>
              <h2 {...headingProps(0)}><PageText id="custom.step1.title" label="Step title">Tell Fufs your idea</PageText></h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base"><PageText id="custom.step1.text" label="Step text">
                Describe it in your own words. Photos help a lot, but they&apos;re optional.
              </PageText></p>
            </header>

            <Textarea
              id="custom-concept"
              label="Your idea"
              rows={6}
              required
              maxLength={FIELD_LIMITS.conceptDescription}
              placeholder={IDEA_PLACEHOLDER}
              helperText="Mention what it's for — a wedding, Eid, a party or every day."
              value={form.conceptDescription}
              error={errors.conceptDescription}
              onChange={(event) => update("conceptDescription", event.target.value)}
            />

            <div className="flex flex-col gap-2.5">
              <FieldLabel optional>Inspiration photos</FieldLabel>
              {lostPhotos > 0 && images.length === 0 && (
                <p className="rounded-xl bg-warning-subtle px-3 py-2.5 text-sm text-warning">
                  Photos can&apos;t be kept when you leave the page — please add {lostPhotos === 1 ? "it" : "them"} again.
                </p>
              )}
              <ReferenceUploader images={images} onChange={handleImagesChange} disabled={isSubmitting} />
            </div>

            <div className="flex flex-col gap-3">
              <FieldLabel id="custom-colour-chips-label" optional>Colours</FieldLabel>
              <div role="group" aria-labelledby="custom-colour-chips-label" className="flex flex-wrap gap-2">
                {COLOUR_CHIPS.map((colour) => (
                  <Chip
                    key={colour}
                    selected={hasListItem(form.colorPalette, colour)}
                    onClick={() => update("colorPalette", toggleListItem(form.colorPalette, colour))}
                  >
                    {colour}
                  </Chip>
                ))}
              </div>
              <Input
                id="custom-colours"
                aria-label="Colours, in your own words"
                placeholder="Or type them, e.g. dusty rose and pearl"
                maxLength={FIELD_LIMITS.colorPalette}
                value={form.colorPalette}
                error={errors.colorPalette}
                onChange={(event) => update("colorPalette", event.target.value)}
              />
            </div>
          </section>

          {/* ── Step 2: Shape, length & fit ───────────────────────────── */}
          <section hidden={step !== 1} aria-labelledby="custom-step-1-heading" className="flex flex-col gap-8 animate-fade">
            <header className="flex flex-col gap-2">
              <span className="eyebrow text-accent">Step 2 of 3</span>
              <h2 {...headingProps(1)}><PageText id="custom.step2.title" label="Step title">Shape, length & fit</PageText></h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base"><PageText id="custom.step2.text" label="Step text">
                Not sure? Pick what feels closest — Fufs can suggest changes when she replies.
              </PageText></p>
            </header>

            <div className="flex flex-col gap-3">
              <FieldLabel id="custom-shape-label">Shape</FieldLabel>
              <div
                id="custom-shape"
                role="radiogroup"
                aria-labelledby="custom-shape-label"
                tabIndex={-1}
                className="grid grid-cols-3 gap-2.5 focus:outline-none sm:grid-cols-5"
              >
                {AVAILABLE_SHAPES.map((shape) => {
                  const selected = form.shape === shape.id;
                  return (
                    <button
                      key={shape.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => update("shape", shape.id)}
                      className={cn(
                        "flex min-h-11 flex-col items-center gap-2 rounded-xl border px-2 py-3 text-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/20",
                        selected
                          ? "border-accent bg-accent-subtle text-accent"
                          : "border-border bg-surface text-muted-foreground hover:border-accent/60",
                      )}
                    >
                      <ShapeIcon shape={shape.id} />
                      <span className={cn("text-sm font-medium", selected ? "text-accent" : "text-foreground")}>
                        {shape.name}
                      </span>
                      <span className="hidden text-xs leading-snug text-muted-foreground sm:block">{shape.description}</span>
                    </button>
                  );
                })}
              </div>
              <FieldError id="custom-shape-error" message={errors.shape} />
            </div>

            <div className="flex flex-col gap-3">
              <FieldLabel id="custom-length-label">Length</FieldLabel>
              <div
                id="custom-length"
                role="radiogroup"
                aria-labelledby="custom-length-label"
                tabIndex={-1}
                className="flex flex-wrap gap-2 focus:outline-none"
              >
                {AVAILABLE_LENGTHS.map((length) => (
                  <Chip
                    key={length.id}
                    role="radio"
                    selected={form.length === length.id}
                    onClick={() => update("length", length.id)}
                  >
                    {length.name}
                    <span className="text-xs text-muted-foreground">· {length.description}</span>
                  </Chip>
                ))}
              </div>
              <FieldError id="custom-length-error" message={errors.length} />
            </div>

            <div className="flex flex-col gap-3">
              <FieldLabel id="custom-sizing-label">Your size</FieldLabel>

              {usingSavedFit && profile ? (
                <div className="flex flex-col gap-3 rounded-2xl border border-accent/50 bg-accent-subtle/50 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <Ruler className="size-4 text-accent" aria-hidden="true" />
                      Using your saved size from Find my size
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setUseSavedFit(false);
                        if (!form.customMeasurements.trim()) update("customMeasurements", savedFitText);
                      }}
                      className="min-h-11 rounded-full px-3 text-sm font-medium text-accent underline underline-offset-4 hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      Change
                    </button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {profile.recommended === "custom"
                      ? "A custom fit — your nails sit between the standard sizes."
                      : `Size ${SIZE_LABELS[profile.recommended]}`}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">{profile.widths.join(" · ")} mm (thumb → pinky)</p>
                </div>
              ) : (
                <div
                  id="custom-sizing"
                  role="radiogroup"
                  aria-labelledby="custom-sizing-label"
                  aria-describedby={errors.sizingPreference ? "custom-sizing-error" : undefined}
                  tabIndex={-1}
                  className="flex flex-col gap-2.5 focus:outline-none"
                >
                  {AVAILABLE_SIZING_OPTIONS.map((option) => {
                    const selected = form.sizingPreference === option.id;
                    return (
                      <div
                        key={option.id}
                        className={cn(
                          "rounded-2xl border transition-colors duration-150",
                          selected ? "border-accent bg-accent-subtle/40" : "border-border bg-surface",
                        )}
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => chooseSizing(option.id)}
                          className="flex min-h-11 w-full items-start gap-3 rounded-2xl p-4 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/20"
                        >
                          <span
                            className={cn(
                              "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                              selected ? "border-accent" : "border-border",
                            )}
                            aria-hidden="true"
                          >
                            {selected && <span className="size-2.5 rounded-full bg-accent" />}
                          </span>
                          <span className="flex flex-col gap-0.5">
                            <span className="text-sm font-medium text-foreground">{option.name}</span>
                            <span className="text-sm text-muted-foreground">{option.description}</span>
                          </span>
                        </button>

                        {selected && option.id === "standard" && (
                          <div className="flex flex-col gap-2 px-4 pb-4 sm:pl-12">
                            <div
                              id="custom-size"
                              role="radiogroup"
                              aria-label="Standard size"
                              aria-describedby={errors.standardSize ? "custom-size-error" : undefined}
                              tabIndex={-1}
                              className="flex flex-wrap gap-2 focus:outline-none"
                            >
                              {STANDARD_SIZES.map((size) => (
                                <Chip
                                  key={size.id}
                                  role="radio"
                                  selected={form.standardSize === size.label}
                                  onClick={() => update("standardSize", size.label)}
                                  className="min-w-14 font-medium"
                                >
                                  {size.label}
                                </Chip>
                              ))}
                            </div>
                            <FieldError id="custom-size-error" message={errors.standardSize} />
                          </div>
                        )}

                        {selected && option.id === "custom_measurements" && (
                          <div className="flex flex-col gap-3 px-4 pb-4 sm:pl-12">
                            <Link
                              href="/size-guide"
                              onClick={() => {
                                // Come back to the saved size, and keep everything typed so far.
                                setUseSavedFit(null);
                                writeDraft({ form, step, useSavedFit: null, photoCount: images.length || lostPhotos });
                              }}
                              className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-accent-subtle px-5 text-xs font-medium uppercase tracking-[0.14em] text-accent transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                            >
                              <Ruler className="size-4" aria-hidden="true" />
                              Measure with Find my size
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {images.length > 0
                                ? "Your answers are kept, but photos will need adding again when you come back."
                                : "Your answers are kept — just come back when you're done."}
                            </p>
                            <Input
                              id="custom-measurements"
                              label="Or type your widths in mm"
                              placeholder="Thumb 16 · Index 12 · Middle 13 · Ring 12 · Pinky 10"
                              maxLength={FIELD_LIMITS.customMeasurements}
                              value={form.customMeasurements}
                              error={errors.customMeasurements}
                              onChange={(event) => update("customMeasurements", event.target.value)}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <FieldError id="custom-sizing-error" message={errors.sizingPreference} />
              {!usingSavedFit && profile && (
                <button
                  type="button"
                  onClick={() => setUseSavedFit(null)}
                  className="min-h-11 self-start rounded-full px-1 text-sm font-medium text-accent underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Use my saved size instead
                </button>
              )}
            </div>
          </section>

          {/* ── Step 3: Your details & date ───────────────────────────── */}
          <section hidden={step !== 2} aria-labelledby="custom-step-2-heading" className="flex flex-col gap-7 animate-fade">
            <header className="flex flex-col gap-2">
              <span className="eyebrow text-accent">Step 3 of 3</span>
              <h2 {...headingProps(2)}><PageText id="custom.step3.title" label="Step title">Where can Fufs reply?</PageText></h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base"><PageText id="custom.step3.text" label="Step text">
                She&apos;ll send your design and quote here. Nothing is charged now.
              </PageText></p>
            </header>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                id="custom-name"
                label="Your name"
                autoComplete="name"
                required
                maxLength={FIELD_LIMITS.name}
                value={form.name}
                error={errors.name}
                onChange={(event) => update("name", event.target.value)}
              />
              <Input
                id="custom-email"
                type="email"
                label="Email"
                autoComplete="email"
                inputMode="email"
                required
                maxLength={FIELD_LIMITS.email}
                value={form.email}
                error={errors.email}
                onChange={(event) => update("email", event.target.value)}
              />
              <Input
                id="custom-whatsapp"
                type="tel"
                label="WhatsApp number (optional)"
                autoComplete="tel"
                inputMode="tel"
                placeholder="0300 1234567"
                helperText="The quickest way for Fufs to reply."
                maxLength={FIELD_LIMITS.whatsapp}
                value={form.whatsapp}
                error={errors.whatsapp}
                onChange={(event) => update("whatsapp", event.target.value)}
              />
              <Input
                id="custom-instagram"
                label="Instagram (optional)"
                placeholder="@yourhandle"
                autoCapitalize="none"
                autoCorrect="off"
                maxLength={FIELD_LIMITS.instagram}
                value={form.instagram}
                error={errors.instagram}
                onChange={(event) => update("instagram", event.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                id="custom-date"
                type="date"
                label="Needed by (optional)"
                min={minDate}
                helperText="For a wedding or event, add the date so Fufs can plan."
                value={/^\d{4}-\d{2}-\d{2}$/.test(form.eventDate) ? form.eventDate : ""}
                error={errors.eventDate}
                onChange={(event) => update("eventDate", event.target.value)}
              />
            </div>

            <div className="flex flex-col gap-3">
              <FieldLabel id="custom-budget-label" optional>Budget</FieldLabel>
              <div
                id="custom-budget"
                role="radiogroup"
                aria-labelledby="custom-budget-label"
                tabIndex={-1}
                className="flex flex-wrap gap-2 focus:outline-none"
              >
                {BUDGET_OPTIONS.map((option) => (
                  <Chip
                    key={option}
                    role="radio"
                    selected={form.budgetGuidance === option}
                    onClick={() => update("budgetGuidance", form.budgetGuidance === option ? "" : option)}
                  >
                    {option}
                  </Chip>
                ))}
              </div>
              <p className="text-xs text-muted-foreground"><PageText id="custom.budget.note" label="Note">
                Just a guide — Fufs will quote the exact price for your design.
              </PageText></p>
              <FieldError id="custom-budget-error" message={errors.budgetGuidance} />
            </div>

            <Textarea
              id="custom-notes"
              label="Anything else? (optional)"
              rows={3}
              maxLength={FIELD_LIMITS.additionalNotes - 60}
              placeholder="e.g. I have short nail beds, or I'd like a spare nail."
              value={form.additionalNotes}
              error={errors.additionalNotes}
              onChange={(event) => update("additionalNotes", event.target.value)}
            />

            <div className="rounded-2xl border border-border bg-surface-subtle/60 p-4 text-sm">
              <p className="eyebrow mb-2 text-muted-foreground">Your request</p>
              <ul className="flex flex-col gap-1 text-foreground">
                <li className="line-clamp-2">{form.conceptDescription || "—"}</li>
                <li className="text-muted-foreground">
                  {shapeName}, {lengthName.toLowerCase()} · {sizeSummary}
                  {images.length > 0 && ` · ${images.length} photo${images.length === 1 ? "" : "s"}`}
                </li>
              </ul>
            </div>
          </section>

          {/* ── Actions ───────────────────────────────────────────────── */}
          <div className="flex flex-col gap-4 border-t border-border pt-6">
            <div aria-live="assertive" aria-atomic="true">
              {submitError && (
                <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-subtle px-3 py-2.5 text-sm text-danger">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </p>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              {step > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={() => goTo((step - 1) as Step)}
                  disabled={isSubmitting}
                  leftIcon={<ArrowLeft className="size-4" aria-hidden="true" />}
                >
                  Back
                </Button>
              ) : (
                <span className="hidden sm:block" />
              )}
              <Button
                type="submit"
                variant={step === 2 ? "accent" : "primary"}
                size="lg"
                isLoading={isSubmitting}
                disabled={isSubmitting}
                rightIcon={step < 2 ? <ArrowRight className="size-4" aria-hidden="true" /> : undefined}
                className="w-full sm:w-auto sm:min-w-52"
              >
                {step < 2 ? "Continue" : isSubmitting ? "Sending…" : "Send my request"}
              </Button>
            </div>

            {step === 2 && (
              <p className="text-center text-xs leading-relaxed text-muted-foreground sm:text-right"><PageText id="custom.submit.note" label="Note">
                No payment now. Fufs confirms the design and price with you first.
              </PageText></p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function formatPickedDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(
    new Date(`${value}T00:00:00Z`),
  );
}
