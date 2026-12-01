export interface AboutSectionPoint {
  title: string;
  description: string;
}

export const aboutHero = {
  eyebrow: "About",
  title: "Made by Fufs.",
  description:
    "Fatima, known as Fufs, makes press-on nails by hand in Lahore — from everyday neutrals to one-off custom sets.",
};

export const aboutStory = {
  eyebrow: "The studio",
  title: "Small batches, made by hand.",
  paragraphs: [
    "Nails by Fufs started with a simple idea: wear the nails you love whenever you want, without the salon chair.",
    "Fufs shapes, paints and finishes every set herself, in small batches, in your size.",
    "Choose a design from the shop, or share an idea and she'll make a set of your own.",
  ],
};

export const aboutPhilosophy: AboutSectionPoint[] = [
  {
    title: "Finished by hand",
    description: "Each nail is painted, detailed and sealed for a glossy, lasting finish.",
  },
  {
    title: "Colours with a mood",
    description: "Deep cherries, milky glazes, soft velvets and blush tones — chosen to wear together.",
  },
  {
    title: "Gentle and reusable",
    description: "Comes off with warm water, without damage, so you can wear your set again.",
  },
];

export const aboutCta = {
  eyebrow: "Explore",
  title: "Find a set made for your mood.",
  description: "Browse ready-to-wear designs, or ask Fufs to make one just for you.",
  primaryCta: { label: "Browse the shop", href: "/shop" },
  secondaryCta: { label: "Request a custom set", href: "/custom" },
};
