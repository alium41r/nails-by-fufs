/**
 * How it works — the customer journey in four plain steps, then wear tips.
 *
 * The steps describe how ordering actually works here: there is no checkout
 * payment. A customer sends a request, the studio confirms it by message
 * (usually WhatsApp) and arranges payment, then the set is made by hand.
 */

export type StepIcon = "browse" | "size" | "message" | "gift";

export interface ProcessStepItem {
  number: string;
  icon: StepIcon;
  title: string;
  description: string;
  link: { label: string; href: string };
}

export interface CareNoteItem {
  title: string;
  description: string;
}

export const howItWorksHero = {
  eyebrow: "How it works",
  title: "Your set, made simple.",
  description:
    "Pick a design, find your size and send a request. Fufs confirms everything with you on WhatsApp before she starts.",
};

export const processStepsData: ProcessStepItem[] = [
  {
    number: "01",
    icon: "browse",
    title: "Choose a set",
    description:
      "Browse ready-to-wear designs in different shapes and lengths — or tell Fufs your own idea for a custom set.",
    link: { label: "Browse the shop", href: "/shop" },
  },
  {
    number: "02",
    icon: "size",
    title: "Find your size",
    description:
      "Pick XS to L from the size guide, or measure your nails at home for a fit made just for you.",
    link: { label: "Find my size", href: "/size-guide" },
  },
  {
    number: "03",
    icon: "message",
    title: "Send your request",
    description:
      "No payment online. Fufs messages you to confirm your set and size, and arranges payment with you.",
    link: { label: "Help & FAQ", href: "/faq" },
  },
  {
    number: "04",
    icon: "gift",
    title: "Made by hand for you",
    description:
      "Your set is painted and finished by hand, then sent to you. Follow its progress any time.",
    link: { label: "Track my order", href: "/track" },
  },
];

export const careNotesData: CareNoteItem[] = [
  {
    title: "Apply",
    description:
      "Push back cuticles, buff lightly and wipe with the prep pad. Use tabs for a day or two, or glue for longer wear. Press each nail for 15–20 seconds.",
  },
  {
    title: "Remove gently",
    description:
      "Never pry them off. Soak your fingertips in warm soapy water with a drop of cuticle oil for 10–15 minutes and they lift away.",
  },
  {
    title: "Wear again",
    description:
      "Clean off any glue and keep your set in its box between wears, ready for the next occasion.",
  },
];

export const howItWorksCta = {
  eyebrow: "Ready?",
  title: "Find your next set.",
  description: "Browse ready-to-wear designs, or ask Fufs to make one just for you.",
  primaryCta: { label: "Browse the shop", href: "/shop" },
  secondaryCta: { label: "Request a custom set", href: "/custom" },
};
