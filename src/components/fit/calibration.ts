import { DEFAULT_PX_PER_MM } from "@/lib/fit-profile";

/**
 * Screen calibration for the Fit Finder: how many CSS pixels make one real
 * millimetre on this screen, found by matching an on-screen card to a real one.
 *
 * Remembered per device. The value is tied to the screen size and pixel ratio it
 * was measured at, because browser zoom and a different monitor both change it;
 * when either differs the saved value is ignored and the customer matches again.
 */

const STORAGE_KEY = "nails-by-fufs-screen-calibration";

export const MIN_PX_PER_MM = 2.5;
export const MAX_PX_PER_MM = 9;
export const PX_PER_MM_STEP = 0.01;

/** Nail widths the on-screen measurer offers, in mm. */
export const MEASURE_MIN_MM = 6;
export const MEASURE_MAX_MM = 22;
export const MEASURE_STEP_MM = 0.5;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function clampPxPerMm(value: number): number {
  return Math.round(clamp(value, MIN_PX_PER_MM, MAX_PX_PER_MM) * 100) / 100;
}

function screenSignature(): string {
  const { width, height } = window.screen;
  // Sorted so turning a phone sideways does not throw the calibration away.
  return `${Math.min(width, height)}x${Math.max(width, height)}@${window.devicePixelRatio || 1}`;
}

export function loadCalibration(): number | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { pxPerMm?: unknown; screen?: unknown };
    if (typeof parsed.pxPerMm !== "number" || !Number.isFinite(parsed.pxPerMm)) return null;
    if (parsed.screen !== screenSignature()) return null;
    return clampPxPerMm(parsed.pxPerMm);
  } catch {
    return null;
  }
}

export function saveCalibration(pxPerMm: number): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ pxPerMm: clampPxPerMm(pxPerMm), screen: screenSignature(), savedAt: new Date().toISOString() }),
    );
  } catch {
    // Storage unavailable: the value still lives for this visit.
  }
}

/**
 * A starting point for the slider. Phones pack roughly 6 CSS pixels into a
 * millimetre, desktop screens close to the nominal 3.8, so the outline starts
 * near the right size and the customer only nudges it.
 */
export function guessPxPerMm(): number {
  try {
    if (window.matchMedia("(pointer: coarse)").matches) return 6.2;
  } catch {
    // matchMedia unavailable: fall through to the nominal value.
  }
  return clampPxPerMm(DEFAULT_PX_PER_MM);
}

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

/** "12.5" — widths are always shown to at most one decimal place. */
export function formatMm(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
