"use client";

import React from "react";
import Link from "next/link";
import { ImagePlaceholder } from "@/components/media/ImagePlaceholder";
import type { CatalogueProduct } from "@/lib/catalogue";
import { publicPrice } from "@/lib/currency";
import { productReferencePhoto } from "@/lib/nail-photography";
import { useStudioProduct } from "@/lib/studio/hooks";
import { StudioCardFrame } from "@/components/studio/StudioCardFrame";

export interface ProductCardProps {
  product: CatalogueProduct;
  className?: string;
  priority?: boolean;
  href?: string;
}

/**
 * Product cards opt out of `<Link>`'s automatic prefetch.
 *
 * ## Why this is not just a preference
 *
 * A product detail route is dynamic, so with the default `prefetch="auto"` the
 * router can only fetch the route's static App Shell — down to the nearest
 * `loading.js`. It cannot fetch the product content itself. The click therefore
 * still performs its own full RSC request, and the prefetch is pure overhead.
 *
 * That overhead was previously severe: the navigation latency audit measured
 * nine product prefetches firing the moment `/shop` rendered, each costing a
 * full server render (400–1276 ms, three database queries against another
 * region) for a response containing no page content. Those concurrent renders
 * saturated the Prisma connection pool and degraded real navigations.
 *
 * The catalogue cache and the `loading.tsx` boundary have since removed that
 * cost — a prefetch is now ~15–25 ms and the boundary paints immediately — but
 * the requests still buy nothing, so a grid of products would keep firing one
 * useless server render per card on every catalogue page.
 *
 * ## Why this is safe
 *
 * The remaining navigation cost is a single RSC request for the destination,
 * which is served from the cached catalogue in ~11 ms, and the route paints its
 * `loading.tsx` boundary the instant the link is clicked. Prefetching is left
 * enabled everywhere else — this is scoped to product cards, not disabled
 * globally.
 */
export function ProductCard({ product, className, priority, href }: ProductCardProps) {
  const merged = useStudioProduct(product);
  const primary = merged.images.find((image) => image.url);
  const reference = primary ? undefined : productReferencePhoto(merged.slug);
  const price = publicPrice(merged.price);

  return (
    <StudioCardFrame
      entityType="product"
      id={merged.id}
      name={merged.name}
      isUnpriced={merged.isUnpriced}
      isMissingImage={!primary}
      isActive={merged.isActive}
      featured={merged.featured}
      className={className}
    >
      <Link
        href={href ?? `/product/${merged.slug}`}
        prefetch={false}
        className="group/card flex w-full select-none flex-col gap-3 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:gap-4"
        aria-label={`${merged.name}, ${merged.descriptor}, ${price}`}
      >
        <div className="relative w-full">
          <ImagePlaceholder
            ratio="portrait"
            src={primary?.url ?? reference?.url}
            alt={primary?.alt ?? reference?.alt ?? ""}
            label={merged.name}
            eager={priority}
            sizes="(max-width: 767px) 46vw, (max-width: 1023px) 30vw, 23vw"
            interactive
            className="w-full"
          />

          {merged.tag && (
            <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full bg-background/85 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-foreground shadow-soft backdrop-blur-sm sm:left-3 sm:top-3">
              {merged.tag}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1 px-1">
          <h3 className="font-display text-lg font-normal leading-snug text-foreground text-balance transition-colors group-hover/card:text-accent sm:text-xl">
            {merged.name}
          </h3>
          {merged.descriptor && (
            <p className="line-clamp-1 text-xs text-muted-foreground">{merged.descriptor}</p>
          )}
          <p className="pt-0.5 text-sm font-medium text-foreground">{price}</p>
        </div>
      </Link>
    </StudioCardFrame>
  );
}
