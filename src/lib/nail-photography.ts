export const nailPhoto = (name: string) => `/images/nails/${name}.webp`;

const productReferences: Record<string, string> = {
  "glazed-truffle": "Glossy nude nails with a fine line accent",
  "alabaster-aura": "Milky white manicure",
  "smoked-quartz": "Glossy black pointed nails",
  "raw-terracotta": "Brown manicure with gold rings",
  "cherry-glaze": "Short burgundy nails",
  "blush-chrome": "Shimmery pink manicure",
  "espresso-french": "Fine French tips in warm sunlight",
  "opaline-petal": "Pink floral nail art",
};

const collectionReferences: Record<string, string> = {
  "core-edit": "Nude manicured hands on white fabric",
  "season-01": "Glossy red nail art against gold fabric",
  "raw-earth": "Warm-toned manicure with rings",
};

function referencePhoto(slug: string, descriptions: Record<string, string>) {
  if (!Object.hasOwn(descriptions, slug)) return undefined;
  return { url: nailPhoto(slug), alt: descriptions[slug] };
}

export function productReferencePhoto(slug: string) {
  return referencePhoto(slug, productReferences);
}

export function collectionReferencePhoto(slug: string) {
  return referencePhoto(slug, collectionReferences);
}
