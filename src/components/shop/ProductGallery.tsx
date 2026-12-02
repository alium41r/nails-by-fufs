"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { CatalogueImage, CatalogueProduct } from "@/lib/catalogue";
import { productReferencePhoto } from "@/lib/nail-photography";
import { useStudio, useStudioImages } from "@/lib/studio/hooks";
import { cn } from "@/lib/utils";
import { Camera, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { PageText } from "@/components/studio/InlineEdit";

export interface ProductGalleryProps {
  images: CatalogueImage[];
  productName: string;
  productId?: string;
  productSlug: string;
}

interface Slide {
  id: string;
  url: string | null;
  alt: string;
}

/**
 * One photograph in the gallery, with a graceful fallback chain.
 *
 * ## Why the gallery no longer renders through `ImagePlaceholder`
 *
 * The main frame used to hand its URL straight to `ImagePlaceholder`, which has no
 * error handling. Any URL that failed to load — a Storage object that was removed,
 * a draft `blob:` preview restored after a reload, an image the CSP refused —
 * left the frame as an empty box with a transparent `<img>` in it: the "blank
 * gallery" the product page was showing. Each slide now tries its own photo,
 * then the studio's reference photo for the product, and finally falls back to
 * the named placeholder, so the frame can never end up empty.
 */
function GalleryPhoto({
  src,
  fallback,
  alt,
  label,
  eager,
  sizes,
  className,
}: {
  src: string | null;
  fallback?: string;
  alt: string;
  label: string;
  eager?: boolean;
  sizes: string;
  className?: string;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const current = [src, fallback].find(
    (candidate): candidate is string => typeof candidate === "string" && candidate !== "" && !failed.includes(candidate),
  );

  return (
    <div
      className={cn(
        "relative isolate w-full overflow-hidden bg-surface-subtle",
        className,
      )}
    >
      {current ? (
        <Image
          key={current}
          src={current}
          alt={alt}
          fill
          sizes={sizes}
          unoptimized={!current.startsWith("/images/nails/")}
          draggable={false}
          className="object-cover"
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          onError={() => setFailed((previous) => [...previous, current])}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
          <span className="font-display text-lg text-muted-foreground">{label}</span>
        </div>
      )}
    </div>
  );
}

export function ProductGallery({ images: initialImages, productName, productId, productSlug }: ProductGalleryProps) {
  const { isEditing, openImageManager } = useStudio();

  // Synthetic stub to hook into studio drafts if productId is supplied
  const productStub = React.useMemo(() => {
    return {
      id: productId || "",
      name: productName,
      images: initialImages,
    } as unknown as CatalogueProduct;
  }, [productId, productName, initialImages]);

  const { catalogueImages } = useStudioImages(productStub);
  const photos = (productId ? catalogueImages : initialImages).filter((image) => image.url);
  const reference = productReferencePhoto(productSlug);

  const slides: Slide[] =
    photos.length > 0
      ? photos.map((image, index) => ({
          id: image.id,
          url: image.url,
          alt: image.alt || `${productName} photo ${index + 1}`,
        }))
      : [{ id: "reference", url: reference?.url ?? null, alt: reference?.alt ?? productName }];

  const usingReference = photos.length === 0 && Boolean(reference);
  const count = slides.length;

  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = Math.min(activeIndex, count - 1);

  // Keep the active dot / thumbnail in step with native swipe scrolling.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const width = track.clientWidth || 1;
        setActiveIndex(Math.max(0, Math.min(count - 1, Math.round(track.scrollLeft / width))));
      });
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", onScroll);
    };
  }, [count]);

  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current;
      const next = (index + count) % count;
      setActiveIndex(next);
      if (!track) return;
      const reduceMotion =
        typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      track.scrollTo({ left: next * track.clientWidth, behavior: reduceMotion ? "auto" : "smooth" });
    },
    [count],
  );

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (count < 2) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(safeIndex + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(safeIndex - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(count - 1);
    }
  };

  const showThumbs = count > 1 || (isEditing && productId);

  return (
    <div className="flex w-full flex-col gap-3 sm:gap-4">
      <div className="group/gallery relative">
        <div
          ref={trackRef}
          role="region"
          aria-roledescription="carousel"
          aria-label={`Photos of ${productName}`}
          tabIndex={count > 1 ? 0 : -1}
          onKeyDown={onKeyDown}
          className={cn(
            "no-scrollbar flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl border border-border/60 bg-surface-subtle",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          )}
        >
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}`}
              aria-hidden={index !== safeIndex}
              className="w-full shrink-0 snap-center snap-always"
            >
              <GalleryPhoto
                src={slide.url}
                fallback={reference?.url}
                alt={slide.alt}
                label={productName}
                eager={index === 0}
                sizes="(max-width: 1023px) 100vw, 55vw"
                className="aspect-[4/5]"
              />
            </div>
          ))}
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => goTo(safeIndex - 1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/80 text-foreground shadow-soft backdrop-blur-sm transition-[opacity,background-color] hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:inline-flex sm:opacity-0 sm:group-hover/gallery:opacity-100 sm:focus-visible:opacity-100 cursor-pointer"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => goTo(safeIndex + 1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/80 text-foreground shadow-soft backdrop-blur-sm transition-[opacity,background-color] hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:inline-flex sm:opacity-0 sm:group-hover/gallery:opacity-100 sm:focus-visible:opacity-100 cursor-pointer"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>

            {/* Position dots — the swipe affordance on phones. */}
            <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center gap-1.5 sm:hidden" aria-hidden="true">
              {slides.map((slide, index) => (
                <span
                  key={slide.id}
                  className={cn(
                    "h-1.5 rounded-full bg-background/80 shadow-soft transition-all duration-300",
                    index === safeIndex ? "w-5 bg-foreground" : "w-1.5",
                  )}
                />
              ))}
            </div>
          </>
        )}

        <p className="sr-only" aria-live="polite">
          {count > 1 ? `Photo ${safeIndex + 1} of ${count}` : ""}
        </p>

        {/* Studio Mode: Manage Photos Overlay Button */}
        {isEditing && productId && (
          <div className="absolute right-3 top-3 z-30 flex items-center gap-2">
            <button
              type="button"
              onClick={() => openImageManager(productId)}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-700/80 bg-stone-950/90 px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-stone-100 shadow-md backdrop-blur-xs transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5 text-accent" />
              <span>Manage Photos ({photos.length})</span>
            </button>
          </div>
        )}
      </div>

      {usingReference && (
        <p className="px-1 text-xs text-muted-foreground"><PageText id="product.reference.note" label="Note">
          Style reference photo. Your set is made by hand in your size and length.
        </PageText></p>
      )}

      {showThumbs && (
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1 sm:gap-3" role="group" aria-label="Choose a photo">
          {count > 1 &&
            slides.map((slide, index) => {
              const isSelected = index === safeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`Show photo ${index + 1} of ${count}`}
                  onClick={() => goTo(index)}
                  className={cn(
                    "relative w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-[border-color,opacity] duration-200 sm:w-20 cursor-pointer",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    isSelected ? "border-accent" : "border-transparent opacity-70 hover:opacity-100",
                  )}
                >
                  <GalleryPhoto
                    src={slide.url}
                    fallback={reference?.url}
                    alt=""
                    label=""
                    sizes="80px"
                    className="aspect-square"
                  />
                </button>
              );
            })}

          {/* Studio Mode: Quick Add Photo Tile */}
          {isEditing && productId && (
            <button
              type="button"
              onClick={() => openImageManager(productId)}
              className="flex aspect-square w-16 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-accent/50 p-2 text-center text-accent transition-colors hover:border-accent hover:bg-accent/5 sm:w-20 cursor-pointer"
              title="Add product photo"
            >
              <Plus className="h-4 w-4" />
              <span className="text-[9px] font-mono uppercase tracking-wider">Add</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
