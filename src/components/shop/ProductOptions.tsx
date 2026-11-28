"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import type { CatalogueProduct } from "@/lib/catalogue";
import { useCart } from "@/providers/CartProvider";
import { useStudioProduct } from "@/lib/studio/hooks";
import { Info, Minus, Plus } from "lucide-react";
import { MAX_QUANTITY_PER_LINE } from "@/lib/order-validation";
import { cn } from "@/lib/utils";

export interface ProductOptionsProps {
  product: CatalogueProduct;
}

const AVAILABLE_SIZES = [
  { id: "xs", label: "XS" },
  { id: "s", label: "S" },
  { id: "m", label: "M" },
  { id: "l", label: "L" },
  { id: "custom", label: "Custom" },
];

const AVAILABLE_LENGTHS = ["Short", "Medium", "Long"] as const;

export function ProductOptions({ product }: ProductOptionsProps) {
  const merged = useStudioProduct(product);
  const { addItem } = useCart();
  const groupId = useId();
  const [selectedSize, setSelectedSize] = useState("");
  /**
   * The customer's own pick wins; until they make one, the row follows the
   * catalogue default, so a length edited in Studio Mode shows up here instead
   * of the value captured on first render.
   *
   * The cart is still handed the untouched `product`, never the Studio draft.
   */
  const [chosenLength, setChosenLength] = useState<string | null>(null);
  const selectedLength = chosenLength ?? merged.length ?? product.length ?? "Medium";
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<"added" | "size" | "limit" | null>(null);

  const handleAddToCart = () => {
    if (!selectedSize) {
      setFeedback("size");
      document.getElementById(`${groupId}-xs`)?.focus();
      return;
    }
    setFeedback(addItem(product, selectedSize, selectedLength, quantity) ? "added" : "limit");
  };

  return (
    <div className="flex flex-col gap-6 pt-2">
      {/* Sizing Selector */}
      <fieldset className="flex flex-col gap-2.5">
        <legend className="text-sm font-medium text-foreground">Size</legend>
        <div className="flex justify-end -mt-5">
          <Link
            href="/size-guide"
            className="inline-flex items-center gap-1 text-[11px] text-accent hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
          >
            <Info className="h-3 w-3" />
            <span>Size Guide</span>
          </Link>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {AVAILABLE_SIZES.map((size) => {
            const isSelected = size.id === selectedSize;
            return (
              <label key={size.id} className="relative">
                <input className="peer sr-only" type="radio" name={`${groupId}-size`} id={`${groupId}-${size.id}`} checked={isSelected} onChange={() => { setSelectedSize(size.id); setFeedback(null); }} />
                <span
                className={cn(
                  "h-11 border text-xs transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-accent cursor-pointer flex items-center justify-center rounded-xs",
                  isSelected
                    ? "border-accent bg-accent-subtle text-accent font-semibold"
                    : "border-border bg-surface text-foreground hover:border-foreground/40"
                )}
                >{size.label}</span>
              </label>
            );
          })}
        </div>
        {selectedSize === "custom" && <p className="text-sm text-muted-foreground">We’ll confirm your measurements when we contact you about your order.</p>}
      </fieldset>

      {/* Length Preference */}
      <fieldset className="flex flex-col gap-2.5">
        <legend className="text-sm font-medium text-foreground mb-2.5">Length</legend>
        <div className="grid grid-cols-3 gap-2">
          {AVAILABLE_LENGTHS.map((len) => {
            const isSelected = len === selectedLength;
            return (
              <label key={len} className="relative">
                <input className="peer sr-only" type="radio" name={`${groupId}-length`} checked={isSelected} onChange={() => { setChosenLength(len); setFeedback(null); }} />
                <span
                className={cn(
                  "h-11 border text-sm transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-accent cursor-pointer flex items-center justify-center rounded-xs",
                  isSelected
                    ? "border-accent bg-accent-subtle text-accent font-semibold"
                    : "border-border bg-surface text-foreground hover:border-foreground/40"
                )}
                >{len}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Quantity and Add to Bag Button */}
      <div className="flex flex-col gap-2.5 pt-2">
        <div className="flex flex-col sm:flex-row items-stretch gap-3">
          {/* Quantity Controls */}
          <div role="group" aria-label="Quantity" className="flex items-center justify-between border border-border bg-surface h-12 px-3 w-full sm:w-32 shrink-0 rounded-xs">
            <button
              type="button"
              aria-label={`Decrease quantity for ${product.name}`}
              disabled={quantity <= 1}
              onClick={() => { setQuantity((q) => Math.max(1, q - 1)); setFeedback(null); }}
              className="h-8 w-8 inline-flex items-center justify-center text-foreground hover:text-accent disabled:opacity-30 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-xs font-medium text-foreground">
              {quantity}
            </span>
            <button
              type="button"
              aria-label={`Increase quantity for ${product.name}`}
              disabled={quantity >= MAX_QUANTITY_PER_LINE}
              onClick={() => { setQuantity((q) => Math.min(MAX_QUANTITY_PER_LINE, q + 1)); setFeedback(null); }}
              className="h-8 w-8 inline-flex items-center justify-center text-foreground hover:text-accent disabled:opacity-30 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Primary Add to Cart CTA */}
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={handleAddToCart}
            className="flex-1 min-h-[48px] text-xs uppercase tracking-[0.16em]"
          >
            Add to bag
          </Button>
        </div>

        {/* Calm Post-Add Action Row */}
        <div className="flex items-center justify-between gap-3 text-sm" role="status">
          {feedback === "added" && <><span>Added to your bag.</span><Link href="/cart" className="text-accent font-medium underline underline-offset-4">View bag</Link></>}
          {feedback === "size" && <span className="text-accent">Choose a size to continue.</span>}
          {feedback === "limit" && <><span>Your bag has reached its limit for this selection.</span><Link href="/cart" className="text-accent font-medium underline underline-offset-4">Edit bag</Link></>}
        </div>
      </div>

      {/* Secondary Custom Commission Note */}
      <div className="pt-1">
        <Link
          href="/custom"
          className="block text-center sm:text-left text-[11px] text-muted-foreground hover:text-accent transition-colors"
        >
          Need a specific length, custom art, or custom sizing? <span className="underline underline-offset-4">Request a custom set</span>
        </Link>
      </div>
    </div>
  );
}
