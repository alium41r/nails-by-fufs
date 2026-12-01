import { describeWidths, SIZE_LABELS, type FitProfile } from "@/lib/fit-profile";

export interface ShapeOption {
  id: string;
  name: string;
  description: string;
}

export interface LengthOption {
  id: string;
  name: string;
  description: string;
}

export interface SizingOption {
  id: "kit_first" | "standard" | "custom_measurements";
  name: string;
  description: string;
}

export interface UploadedReferenceImage {
  id: string;
  file?: File;
  previewUrl: string;
  name: string;
  sizeFormatted: string;
}

export interface CustomOrderFormState {
  name: string;
  email: string;
  instagram: string;
  /** Optional. There is no phone column: the server adds it to the notes. */
  whatsapp: string;
  shape: string;
  length: string;
  /** Empty until the customer picks one (or a saved fit profile is used). */
  sizingPreference: SizingOption["id"] | "";
  standardSize: string;
  customMeasurements: string;
  colorPalette: string;
  conceptDescription: string;
  /** "YYYY-MM-DD" from the date picker (older clients sent free text). */
  eventDate: string;
  budgetGuidance: string;
  additionalNotes: string;
}

/** Option ids are fixed by the database CHECK constraints — only the words change. */
export const AVAILABLE_SHAPES: ShapeOption[] = [
  { id: "almond", name: "Almond", description: "Soft point, flatters every hand" },
  { id: "short-square", name: "Short square", description: "Neat, flat edge" },
  { id: "oval", name: "Oval", description: "Rounded and natural" },
  { id: "stiletto", name: "Stiletto", description: "Long, sharp point" },
  { id: "coffin", name: "Coffin", description: "Tapered with a flat tip" },
];

export const AVAILABLE_LENGTHS: LengthOption[] = [
  { id: "short", name: "Short", description: "Easy for every day" },
  { id: "medium", name: "Medium", description: "A little longer" },
  { id: "long", name: "Long", description: "Statement length" },
];

export const AVAILABLE_SIZING_OPTIONS: SizingOption[] = [
  {
    id: "standard",
    name: "I know my size",
    description: "Pick XS, S, M or L.",
  },
  {
    id: "custom_measurements",
    name: "I'll measure my nails",
    description: "Measure in two minutes with Find my size, or type your widths in mm.",
  },
  {
    id: "kit_first",
    name: "Help me with sizing",
    description: "Fufs will send you a sizing kit first so the set fits perfectly.",
  },
];

/** Quick colour ideas. They only fill the free-text colour field. */
export const COLOUR_CHIPS = [
  "Nude",
  "Soft pink",
  "Milky white",
  "Red",
  "Burgundy",
  "Black",
  "Pastels",
  "Chrome",
  "Gold",
  "Glitter",
] as const;

/** Budget chips, written straight into the free-text budget field. */
export const BUDGET_OPTIONS = [
  "Under PKR 3,000",
  "PKR 3,000–5,000",
  "PKR 5,000–8,000",
  "PKR 8,000+",
  "Not sure yet",
] as const;

export const INITIAL_CUSTOM_ORDER_STATE: CustomOrderFormState = {
  name: "",
  email: "",
  instagram: "",
  whatsapp: "",
  shape: "almond",
  length: "medium",
  sizingPreference: "",
  standardSize: "",
  customMeasurements: "",
  colorPalette: "",
  conceptDescription: "",
  eventDate: "",
  budgetGuidance: "",
  additionalNotes: "",
};

/* -------------------------------------------------------------------------- */
/* Small pure helpers used by the form (unit-tested)                           */
/* -------------------------------------------------------------------------- */

/** Adds or removes one item from a comma-separated list, keeping what was typed. */
export function toggleListItem(text: string, item: string): string {
  const parts = text.split(",").map((part) => part.trim()).filter(Boolean);
  const index = parts.findIndex((part) => part.toLowerCase() === item.toLowerCase());
  if (index >= 0) parts.splice(index, 1);
  else parts.push(item);
  return parts.join(", ");
}

export function hasListItem(text: string, item: string): boolean {
  return text.split(",").some((part) => part.trim().toLowerCase() === item.toLowerCase());
}

/** The measurements line a saved Find-my-size profile turns into. */
export function fitProfileMeasurements(profile: FitProfile): string {
  const size = profile.recommended === "custom" ? "custom fit" : SIZE_LABELS[profile.recommended];
  return `${describeWidths(profile.widths)} · Recommended size: ${size} (from Find my size)`;
}

/** The message the customer can send the studio after submitting. */
export function customRequestWhatsAppMessage(reference: string, idea: string): string {
  const clean = idea.replace(/\s+/g, " ").trim();
  const excerpt = clean.length > 80 ? `${clean.slice(0, 80).trimEnd()}…` : clean;
  return `Hi Fufs! I just sent a custom set request (ref ${reference})${excerpt ? ` — ${excerpt}` : ""}`;
}

/* -------------------------------------------------------------------------- */
/* In-progress draft (sessionStorage) — text only, never files                 */
/* -------------------------------------------------------------------------- */

export const CUSTOM_DRAFT_KEY = "nails-by-fufs-custom-draft";

export interface CustomOrderDraft {
  form: CustomOrderFormState;
  step: 0 | 1 | 2;
  /** null = use a saved fit profile when there is one; false = the customer chose "Change". */
  useSavedFit: boolean | null;
  /** How many photos were attached when the draft was saved (files cannot be kept). */
  photoCount: number;
}

const FORM_KEYS = Object.keys(INITIAL_CUSTOM_ORDER_STATE) as (keyof CustomOrderFormState)[];
const SIZING_IDS = AVAILABLE_SIZING_OPTIONS.map((option) => option.id) as string[];

/** Validates a draft read back from storage. Unknown or malformed values fall back to defaults. */
export function parseCustomOrderDraft(value: unknown): CustomOrderDraft | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const rawForm = raw.form && typeof raw.form === "object" ? (raw.form as Record<string, unknown>) : null;
  if (!rawForm) return null;

  const form: CustomOrderFormState = { ...INITIAL_CUSTOM_ORDER_STATE };
  for (const key of FORM_KEYS) {
    const field = rawForm[key];
    if (typeof field === "string" && field.length <= 4000) {
      (form as unknown as Record<string, string>)[key] = field;
    }
  }
  if (!SIZING_IDS.includes(form.sizingPreference)) form.sizingPreference = INITIAL_CUSTOM_ORDER_STATE.sizingPreference;
  if (!AVAILABLE_SHAPES.some((shape) => shape.id === form.shape)) form.shape = INITIAL_CUSTOM_ORDER_STATE.shape;
  if (!AVAILABLE_LENGTHS.some((length) => length.id === form.length)) form.length = INITIAL_CUSTOM_ORDER_STATE.length;

  const step = raw.step === 1 || raw.step === 2 ? raw.step : 0;
  const useSavedFit = raw.useSavedFit === false ? false : null;
  const photoCount = typeof raw.photoCount === "number" && raw.photoCount > 0 ? Math.min(Math.floor(raw.photoCount), 6) : 0;

  return { form, step, useSavedFit, photoCount };
}
