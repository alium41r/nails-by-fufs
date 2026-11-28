"use client";

import React, { useState } from "react";
import type { CatalogueImage, CatalogueProduct } from "@/lib/catalogue";
import { productReferencePhoto } from "@/lib/nail-photography";
import { ImagePlaceholder } from "@/components/media/ImagePlaceholder";
import { useStudio, useStudioImages } from "@/lib/studio/hooks";
import { cn } from "@/lib/utils";
import { Camera, Plus } from "lucide-react";

export interface ProductGalleryProps {
  images: CatalogueImage[];
  productName: string;
  productId?: string;
  productSlug: string;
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
  const images = (productId ? catalogueImages : initialImages).filter((image) => image.url);
  const reference = images.length === 0 ? productReferencePhoto(productSlug) : undefined;

  const [activeIndex, setActiveIndex] = useState(0);
  const safeActiveIndex = Math.min(activeIndex, Math.max(0, images.length - 1));

  const activeImage = images[safeActiveIndex];

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Primary Display View */}
      <div className="relative w-full overflow-hidden bg-surface-subtle group/gallery">
        <ImagePlaceholder
          ratio="portrait"
          src={activeImage?.url ?? reference?.url}
          label={productName}
          alt={activeImage?.alt ?? reference?.alt ?? ""}
          sizes="(max-width: 1023px) 94vw, 50vw"
          eager
          className="w-full shadow-xs transition-all duration-300"
        />

        {/* Studio Mode: Manage Photos Overlay Button */}
        {isEditing && productId && (
          <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
            <button
              type="button"
              onClick={() => openImageManager(productId)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider bg-stone-950/90 text-stone-100 hover:bg-accent hover:text-accent-foreground border border-stone-700/80 shadow-md backdrop-blur-xs rounded-xs transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-accent group-hover/gallery:text-inherit" />
              <span>Manage Photos ({images.length})</span>
            </button>
          </div>
        )}
      </div>

      {reference && (
        <p className="text-sm text-muted-foreground">Style reference. Your set is made by hand in your chosen size and length.</p>
      )}

      {/* Multi-Angle Thumbnails */}
      {(images.length > 1 || (isEditing && productId)) && (
        <div
          className="grid grid-cols-4 sm:grid-cols-5 gap-2.5 sm:gap-3"
          role="group"
          aria-label="Product photos"
        >
          {images.map((image, idx) => {
            const isSelected = idx === safeActiveIndex;
            return (
              <div key={image.id} className="relative group/thumb">
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`View ${image.label}`}
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    "w-full relative overflow-hidden border transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent cursor-pointer",
                    isSelected
                      ? "border-accent ring-1 ring-accent"
                      : "border-border hover:border-foreground/40 opacity-70 hover:opacity-100"
                  )}
                >
                  <ImagePlaceholder ratio="square" src={image.url} alt="" sizes="100px" />
                </button>
              </div>
            );
          })}

          {/* Studio Mode: Quick Add Photo Tile */}
          {isEditing && productId && (
            <button
              type="button"
              onClick={() => openImageManager(productId)}
              className="aspect-square border border-dashed border-accent/50 hover:border-accent hover:bg-accent/5 flex flex-col items-center justify-center gap-1 text-accent transition-colors rounded-xs cursor-pointer p-2 text-center"
              title="Add product photo"
            >
              <Plus className="w-4 h-4" />
              <span className="text-[9px] font-mono uppercase tracking-wider">Add</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

