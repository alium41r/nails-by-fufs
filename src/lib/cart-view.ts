import type { CatalogueProduct } from "@/lib/catalogue";
import { formatPrice, publicPrice } from "@/lib/currency";
import { productReferencePhoto } from "@/lib/nail-photography";
import type { CartItem } from "@/providers/CartProvider";

export type CartCatalogue = Record<string, {
  slug: string;
  name: string;
  priceMinor: number | null;
  photoUrl?: string | null;
}>;

export function cartCatalogue(products: CatalogueProduct[]): CartCatalogue {
  return Object.fromEntries(products.map((product) => [product.id, {
    slug: product.slug,
    name: product.name,
    priceMinor: product.priceMinor ?? null,
    photoUrl: product.images.find((image) => image.url)?.url ?? productReferencePhoto(product.slug)?.url,
  }]));
}

export function describeCart(items: CartItem[], catalogue: CartCatalogue) {
  let subtotalMinor = 0;
  let needsQuote = false;
  let hasUnavailable = false;

  const lines = items.map((item) => {
    const product = Object.hasOwn(catalogue, item.productId) ? catalogue[item.productId] : undefined;
    if (!product) hasUnavailable = true;
    else if (product.priceMinor === null) needsQuote = true;
    else subtotalMinor += product.priceMinor * item.quantity;

    return {
      ...item,
      name: product?.name ?? item.name,
      productSlug: product?.slug ?? item.productSlug,
      price: product ? publicPrice(formatPrice(product.priceMinor)) : "Unavailable",
      photoUrl: product?.photoUrl ?? productReferencePhoto(item.productSlug)?.url,
      available: Boolean(product),
    };
  });

  return {
    lines,
    hasUnavailable,
    subtotal: needsQuote ? "Quote required" : formatPrice(subtotalMinor),
  };
}

export type CartLine = ReturnType<typeof describeCart>["lines"][number];
