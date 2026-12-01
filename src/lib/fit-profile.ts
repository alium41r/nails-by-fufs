/**
 * Fit profile — the customer's measured nail widths and the size they map to.
 *
 * The Fit Finder (`/size-guide`) produces one of these; it is remembered on the
 * customer's device, pre-selects their size on every product, and travels with
 * the order so the studio sees exact millimetre widths per finger.
 *
 * Pure module: no React, no storage — safe to import from server code that
 * validates an order. The browser persistence lives in `useFitProfile`
 * (`src/lib/use-fit-profile.ts`).
 */

export const FINGERS = ["Thumb", "Index", "Middle", "Ring", "Pinky"] as const;
export type Finger = (typeof FINGERS)[number];

/** Size ids exactly as the cart and `order_items.selected_size` use them. */
export type StandardSizeId = "xs" | "s" | "m" | "l";
export type FitSizeId = StandardSizeId | "custom";

export interface StandardSize {
  id: StandardSizeId;
  label: string;
  name: string;
  /** Nail widths in mm, thumb → pinky. Mirrors `standardSizesData` in src/data/size-guide.ts. */
  widths: readonly [number, number, number, number, number];
}

export const STANDARD_SIZES: readonly StandardSize[] = [
  { id: "xs", label: "XS", name: "Extra small", widths: [14, 10, 11, 10, 8] },
  { id: "s", label: "S", name: "Small", widths: [15, 11, 12, 11, 9] },
  { id: "m", label: "M", name: "Medium", widths: [16, 12, 13, 12, 10] },
  { id: "l", label: "L", name: "Large", widths: [17, 13, 14, 13, 11] },
];

export const SIZE_LABELS: Record<FitSizeId, string> = { xs: "XS", s: "S", m: "M", l: "L", custom: "Custom" };

/** Plausible natural nail widths. Anything outside is a typo. */
export const MIN_WIDTH_MM = 5;
export const MAX_WIDTH_MM = 25;

/**
 * How far one finger may sit from a standard size before that size is no longer
 * a good fit. Press-ons can be filed slightly narrower, never wider, so a nail
 * that is wider than the size by more than this needs a custom set.
 */
const TOLERANCE_MM = 1;

export interface FitProfile {
  version: 1;
  /** Measured widths in mm, thumb → pinky, one decimal place. */
  widths: [number, number, number, number, number];
  /** The size the Fit Finder recommends. */
  recommended: FitSizeId;
  /** How the widths were measured. */
  method: "screen" | "tape";
  /** ISO timestamp. */
  savedAt: string;
}

export interface FitRecommendation {
  size: FitSizeId;
  /** The closest standard size, even when the recommendation is custom. */
  closest: StandardSizeId;
  /** Per-finger difference from the closest size, in mm (positive = nail wider). */
  differences: number[];
  /** A friendly one-line explanation. */
  summary: string;
}

export function roundMm(value: number): number {
  return Math.round(value * 10) / 10;
}

export function isPlausibleWidth(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= MIN_WIDTH_MM && value <= MAX_WIDTH_MM;
}

/**
 * Picks the standard size that fits best.
 *
 * Score is the summed absolute difference across the five fingers. A size is a
 * *good* fit only when no finger is wider than it by more than the tolerance, and
 * no finger is more than 2 mm narrower (a press-on that overhangs that far looks
 * wrong). When the best size is not a good fit the recommendation is custom.
 */
export function recommendSize(widths: readonly number[]): FitRecommendation {
  let best = STANDARD_SIZES[2];
  let bestScore = Number.POSITIVE_INFINITY;
  for (const size of STANDARD_SIZES) {
    const score = size.widths.reduce((sum, width, index) => sum + Math.abs((widths[index] ?? width) - width), 0);
    // Ties go to the larger size: a press-on can be filed down, not stretched.
    if (score <= bestScore) {
      best = size;
      bestScore = score;
    }
  }

  const differences = best.widths.map((width, index) => roundMm((widths[index] ?? width) - width));
  const tooNarrow = differences.some((difference) => difference > TOLERANCE_MM);
  const tooWide = differences.some((difference) => difference < -2);
  const good = !tooNarrow && !tooWide;

  return {
    size: good ? best.id : "custom",
    closest: best.id,
    differences,
    summary: good
      ? `Size ${best.label} fits all five nails.`
      : `Your nails sit between our sizes, so a custom-fit set will look best. The closest standard size is ${best.label}.`,
  };
}

export function createFitProfile(widths: number[], method: FitProfile["method"]): FitProfile {
  const rounded = widths.map(roundMm) as FitProfile["widths"];
  return {
    version: 1,
    widths: rounded,
    recommended: recommendSize(rounded).size,
    method,
    savedAt: new Date().toISOString(),
  };
}

/** Validates an untrusted value (from storage or a request) into a profile. */
export function parseFitProfile(value: unknown): FitProfile | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (!Array.isArray(raw.widths) || raw.widths.length !== 5 || !raw.widths.every(isPlausibleWidth)) return null;
  const widths = (raw.widths as number[]).map(roundMm) as FitProfile["widths"];
  const method = raw.method === "screen" ? "screen" : "tape";
  const savedAt = typeof raw.savedAt === "string" && !Number.isNaN(Date.parse(raw.savedAt))
    ? new Date(raw.savedAt).toISOString()
    : new Date().toISOString();
  // The recommendation is always recomputed, so a tampered value cannot disagree with the widths.
  return { version: 1, widths, recommended: recommendSize(widths).size, method, savedAt };
}

/** "Thumb 16 · Index 12 · Middle 13 · Ring 12 · Pinky 10 mm" */
export function describeWidths(widths: readonly number[]): string {
  return `${FINGERS.map((finger, index) => `${finger} ${widths[index]}`).join(" · ")} mm`;
}

/* -------------------------------------------------------------------------- */
/* Screen calibration                                                          */
/* -------------------------------------------------------------------------- */

/** ISO/IEC 7810 ID-1 — every bank card, CNIC and driving licence. */
export const CARD_WIDTH_MM = 85.6;
export const CARD_HEIGHT_MM = 53.98;

/**
 * A browser's nominal CSS pixel is 1/96 in (≈3.78 px/mm) but real screens vary
 * widely, which is why the Fit Finder asks the customer to match a card first.
 */
export const DEFAULT_PX_PER_MM = 96 / 25.4;
