export interface ProcessStepItem {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  detail: string;
}

export interface CareNoteItem {
  title: string;
  description: string;
}

export const howItWorksHero = {
  eyebrow: "The Process",
  title: "Your set, made simple.",
  description:
    "Choose a set, find your size, and learn how to apply and remove it at home.",
};

export const processStepsData: ProcessStepItem[] = [
  {
    number: "01",
    title: "Choose",
    subtitle: "Find your shape & aesthetic",
    description:
      "Explore ready-to-wear collections in various lengths and finishes, or request a bespoke concept designed around your event or mood.",
    detail: "Available in Almond, Short Square, Oval, Stiletto, and Coffin shapes.",
  },
  {
    number: "02",
    title: "Size",
    subtitle: "Ensure a natural, seamless fit",
    description:
      "Use our size guide to find your size from XS to L. Choose Custom if you need a fit based on your own measurements.",
    detail: "A proper fit ensures comfortable wear and a seamless cuticle line.",
  },
  {
    number: "03",
    title: "Apply",
    subtitle: "Quick tabs or extended glue",
    description:
      "Prep your natural nails with the included kit. Use adhesive tabs for short wear or nail glue for longer wear.",
    detail: "Prep wipe, buffer, and cuticle pusher are included with every set.",
  },
  {
    number: "04",
    title: "Wear & Reuse",
    subtitle: "Gentle removal & repeat wear",
    description:
      "Soak in warm soapy water for gentle removal without damaging your natural nails. Store your set in the studio box for your next occasion.",
    detail: "Handcrafted durability allows multiple wears when cared for gently.",
  },
];

export const careNotesData: CareNoteItem[] = [
  {
    title: "Clean Preparation",
    description:
      "Buff gently and wipe away natural oils before application to help the adhesive bond securely.",
  },
  {
    title: "No-Force Removal",
    description:
      "Never pry or force nails off. Soaking in warm water with a drop of cuticle oil allows easy, damage-free removal.",
  },
  {
    title: "Studio Storage",
    description:
      "Keep your nails organized and protected in their original presentation box between wears.",
  },
];

export const howItWorksCta = {
  eyebrow: "Next Step",
  title: "Ready to find your set?",
  description:
    "Browse ready-to-wear seasonal edits or commission a bespoke custom set created just for you.",
  primaryCta: { label: "Explore Ready-to-Wear", href: "/shop" },
  secondaryCta: { label: "Request Custom Set", href: "/custom" },
};
