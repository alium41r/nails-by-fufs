/**
 * The friendly choices and the one-word status used everywhere a set is edited.
 *
 * Shared by the dashboard (`/admin/catalogue`, `/admin/products/*`) and the
 * on-page editor (Studio), so both surfaces offer the same shapes and lengths and
 * describe a set's state with the same words. Pure and dependency-free so it can
 * be imported by client components and unit-tested.
 */

/** Nail shapes offered as a picker. A stored shape outside this list is kept. */
export const SET_SHAPES = ["Almond", "Oval", "Round", "Square", "Squoval", "Coffin", "Stiletto"] as const;

/** Lengths the database accepts (`products_default_length_valid`). */
export const SET_LENGTHS = ["Short", "Medium", "Long"] as const;
export type SetLength = (typeof SET_LENGTHS)[number];

/** Tap-to-fill suggestions; finish stays free text. */
export const FINISH_SUGGESTIONS = ["Glossy", "Matte", "Chrome", "Cat eye", "Glitter", "Velvet"] as const;

/** Tap-to-fill suggestions for the small badge on a set's photo. */
export const TAG_SUGGESTIONS = ["New", "Bestseller", "Limited"] as const;

/** The shape list for a picker, keeping a stored value that is not a preset. */
export function shapeOptions(current: string | null | undefined): string[] {
  const value = (current ?? "").trim();
  const presets: string[] = [...SET_SHAPES];
  return value && !presets.some((shape) => shape.toLowerCase() === value.toLowerCase())
    ? [...presets, value]
    : presets;
}

export function isSetLength(value: unknown): value is SetLength {
  return typeof value === "string" && (SET_LENGTHS as readonly string[]).includes(value);
}

/* -------------------------------------------------------------------------- */
/* Status                                                                      */
/* -------------------------------------------------------------------------- */

export type SetState = "live" | "hidden" | "needs-photo" | "needs-price" | "archived";
export type SetTone = "positive" | "neutral" | "attention";

export interface SetStateInput {
  archived: boolean;
  /** "Show in shop" (`is_active`). */
  isActive: boolean;
  hasPhoto: boolean;
  priced: boolean;
  /** True when the set is in a collection that is itself shown in the shop. */
  collectionVisible: boolean;
}

export interface SetStatus {
  state: SetState;
  label: string;
  tone: SetTone;
  /** One plain sentence explaining the label, for the edit screen. */
  reason: string;
}

/**
 * The single state a set is in, in the order the owner should act on it.
 *
 * A set that is switched off reads "Hidden" before anything else — the owner
 * turned it off on purpose, so missing details are not yet a problem. Only a set
 * that is meant to be in the shop is flagged for a missing photo or price.
 */
export function setStatus(input: SetStateInput): SetStatus {
  if (input.archived) {
    return { state: "archived", label: "Archived", tone: "neutral", reason: "Put away. Customers can’t see it." };
  }
  if (!input.isActive) {
    return { state: "hidden", label: "Hidden", tone: "neutral", reason: "Not shown in the shop yet." };
  }
  if (!input.collectionVisible) {
    return {
      state: "hidden",
      label: "Hidden",
      tone: "attention",
      reason: "Its collection isn’t shown in the shop, so this set is hidden too.",
    };
  }
  if (!input.hasPhoto) {
    return { state: "needs-photo", label: "Needs photo", tone: "attention", reason: "In the shop, but without a photo of the set." };
  }
  if (!input.priced) {
    return { state: "needs-price", label: "Needs price", tone: "attention", reason: "In the shop, but customers can’t order it until it has a price." };
  }
  return { state: "live", label: "Live", tone: "positive", reason: "In the shop and ready to order." };
}

/** True when a set is meant to be live but something stops it selling well. */
export function needsAttention(status: SetStatus): boolean {
  return status.state === "needs-photo" || status.state === "needs-price" || (status.state === "hidden" && status.tone === "attention");
}

/** The list filters, in display order. */
export const SET_FILTERS = [
  { value: "all", label: "All" },
  { value: "live", label: "Live" },
  { value: "hidden", label: "Hidden" },
  { value: "attention", label: "Needs attention" },
  { value: "archived", label: "Archived" },
] as const;
export type SetFilter = (typeof SET_FILTERS)[number]["value"];

export function isSetFilter(value: unknown): value is SetFilter {
  return SET_FILTERS.some((filter) => filter.value === value);
}

export function matchesSetFilter(status: SetStatus, filter: SetFilter): boolean {
  switch (filter) {
    case "live":
      return status.state === "live";
    case "hidden":
      return status.state === "hidden";
    case "attention":
      return needsAttention(status);
    case "archived":
      return status.state === "archived";
    default:
      // "All" is the working shop; archived sets have their own view.
      return status.state !== "archived";
  }
}

/**
 * Keeps the rupee price box to a plain amount ("Rs 4,500" → "4500").
 * Paisa are allowed (up to two decimals) but never required.
 */
export function cleanRupees(value: string): string {
  const stripped = value.replace(/[^0-9.]/g, "");
  const [whole = "", ...rest] = stripped.split(".");
  const rupees = whole.replace(/^0+(?=\d)/, "").slice(0, 8);
  if (rest.length === 0) return rupees;
  return `${rupees || "0"}.${rest.join("").slice(0, 2)}`;
}

/** The price box's starting value for a stored minor-unit price. */
export function rupeesFromMinor(priceMinor: number | null | undefined): string {
  if (priceMinor === null || priceMinor === undefined) return "";
  return priceMinor % 100 === 0 ? String(priceMinor / 100) : (priceMinor / 100).toFixed(2);
}
