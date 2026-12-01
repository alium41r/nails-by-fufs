import { FINGERS, STANDARD_SIZES } from "@/lib/fit-profile";

/**
 * Copy and reference data for the Fit Finder page (`/size-guide`).
 *
 * The size chart is built from `STANDARD_SIZES` in `src/lib/fit-profile.ts`, so
 * the table customers read can never disagree with the size the Fit Finder
 * recommends.
 */

export interface StandardSizeRow {
  size: string;
  label: string;
  measurements: number[]; // [Thumb, Index, Middle, Ring, Pinky]
  description: string;
}

export interface ShapeGuideItem {
  name: string;
  description: string;
  bestFor: string;
}

export interface TapeStep {
  title: string;
  instruction: string;
}

export const sizeGuideHero = {
  eyebrow: "Fit Finder",
  title: "Find my size",
  description:
    "Two minutes, right here on your screen. All you need is any bank card or your CNIC.",
};

/** The short how-to shown beside the type-it-in option. */
export const tapeSteps: TapeStep[] = [
  {
    title: "Tape",
    instruction: "Press a strip of clear tape across the widest part of the nail.",
  },
  {
    title: "Mark",
    instruction: "Mark both edges of the nail on the tape with a fine pen.",
  },
  {
    title: "Measure",
    instruction: "Stick the tape on a ruler and read the gap in millimetres.",
  },
];

export const fingerLabels: string[] = [...FINGERS];

const sizeDescriptions: Record<string, string> = {
  xs: "Petite, narrow nails",
  s: "Smaller nails",
  m: "Our most common fit",
  l: "Wider, flatter nails",
};

export const standardSizesData: StandardSizeRow[] = STANDARD_SIZES.map((size) => ({
  size: size.label,
  label: size.name,
  measurements: [...size.widths],
  description: sizeDescriptions[size.id] ?? "",
}));

export const shapeGuideData: ShapeGuideItem[] = [
  {
    name: "Almond",
    description: "Soft tapered sides with a rounded tip.",
    bestFor: "Everyday elegance",
  },
  {
    name: "Short Square",
    description: "A clean straight edge with crisp corners.",
    bestFor: "Typing and busy days",
  },
  {
    name: "Oval",
    description: "A gentle curve that follows your cuticle.",
    bestFor: "A classic, natural look",
  },
  {
    name: "Stiletto",
    description: "A dramatic taper to a fine point.",
    bestFor: "Statement looks and events",
  },
  {
    name: "Coffin",
    description: "Tapered sides ending in a flat tip.",
    bestFor: "Medium and long lengths",
  },
];

export const sizeGuideAdvice = [
  {
    title: "In between sizes?",
    description:
      "Go one size up. A press-on that is a little wide can be filed on the sides, but one that is too narrow can’t be made bigger.",
  },
  {
    title: "Which hand?",
    description:
      "Measure the hand you write with. It is often half a millimetre wider than the other.",
  },
  {
    title: "Still not sure?",
    description:
      "Choose Custom on any set, or request a custom-fit set. We’ll check your sizes with you when we message you.",
  },
];
