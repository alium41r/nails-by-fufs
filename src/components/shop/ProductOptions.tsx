"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Minus, Plus, Ruler } from "lucide-react";

import { prefersReducedMotion } from "@/components/fit/calibration";
import { Button } from "@/components/ui/Button";
import type { CatalogueProduct } from "@/lib/catalogue";
import { publicPrice } from "@/lib/currency";
import { SIZE_LABELS, describeWidths } from "@/lib/fit-profile";
import { MAX_QUANTITY_PER_LINE } from "@/lib/order-validation";
import { useStudioProduct } from "@/lib/studio/hooks";
import { useFitProfile } from "@/lib/use-fit-profile";
import { cn } from "@/lib/utils";
import { useCart } from "@/providers/CartProvider";
import { PageText } from "@/components/studio/InlineEdit";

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

type Feedback =
  | { kind: "added"; summary: string }
  | { kind: "size" }
  | { kind: "limit" }
  | null;

const chipBase =
  "flex h-11 cursor-pointer items-center justify-center rounded-full border text-sm transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring";
const chipIdle = "border-border bg-surface text-foreground hover:border-accent/60";
const chipSelected = "border-accent bg-accent-subtle text-accent font-semibold";

export function ProductOptions({ product }: ProductOptionsProps) {
  const merged = useStudioProduct(product);
  const { addItem } = useCart();
  const { profile, hydrated } = useFitProfile();
  const groupId = useId();
  const sizeGroupRef = useRef<HTMLFieldSetElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);

  /**
   * The customer's own pick wins; until they make one, size follows their saved
   * Fit Finder size and length follows the catalogue default (so a length
   * edited in Studio Mode shows up here instead of the first-render value).
   *
   * The cart is still handed the untouched `product`, never the Studio draft.
   */
  const [chosenSize, setChosenSize] = useState<string | null>(null);
  const selectedSize = chosenSize ?? profile?.recommended ?? "";
  const [chosenLength, setChosenLength] = useState<string | null>(null);
  const selectedLength = chosenLength ?? merged.length ?? product.length ?? "Medium";
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [showStickyBar, setShowStickyBar] = useState(false);

  // Mobile: once the main button has scrolled up out of view, offer a sticky bar.
  useEffect(() => {
    const button = addButtonRef.current;
    if (!button || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setShowStickyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(button);
    return () => observer.disconnect();
  }, []);

  const sizeLabel = AVAILABLE_SIZES.find((size) => size.id === selectedSize)?.label;
  const price = publicPrice(merged.price);

  const handleAddToCart = () => {
    if (!selectedSize) {
      setFeedback({ kind: "size" });
      sizeGroupRef.current?.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
      document.getElementById(`${groupId}-xs`)?.focus({ preventScroll: true });
      return;
    }
    if (addItem(product, selectedSize, selectedLength, quantity)) {
      setFeedback({
        kind: "added",
        summary: `${quantity > 1 ? `${quantity} × ` : ""}${merged.name} · ${sizeLabel ?? selectedSize} · ${selectedLength}`,
      });
    } else {
      setFeedback({ kind: "limit" });
    }
  };

  const clearFeedback = () => setFeedback(null);

  return (
    <div className="flex flex-col gap-6 pt-2">
      {/* Size */}
      <fieldset ref={sizeGroupRef} className="flex flex-col gap-3 scroll-mt-28" aria-describedby={`${groupId}-size-hint`}>
        <legend className="mb-3 text-sm font-medium text-foreground">Size</legend>
        <div className="grid grid-cols-5 gap-2">
          {AVAILABLE_SIZES.map((size) => {
            const isSelected = size.id === selectedSize;
            const isSaved = hydrated && profile?.recommended === size.id;
            return (
              <label key={size.id} className="relative">
                <input
                  className="peer sr-only"
                  type="radio"
                  name={`${groupId}-size`}
                  id={`${groupId}-${size.id}`}
                  value={size.id}
                  checked={isSelected}
                  onChange={() => {
                    setChosenSize(size.id);
                    clearFeedback();
                  }}
                />
                <span className={cn(chipBase, "text-xs sm:text-sm", isSelected ? chipSelected : chipIdle)}>
                  {size.label}
                  {isSaved && <span className="sr-only"> (your saved size)</span>}
                </span>
                {isSaved && (
                  <span
                    className="pointer-events-none absolute -top-1 right-1 h-2.5 w-2.5 rounded-full border-2 border-background bg-accent"
                    aria-hidden="true"
                  />
                )}
              </label>
            );
          })}
        </div>

        <div id={`${groupId}-size-hint`} className="min-h-5 text-sm">
          {hydrated &&
            (profile ? (
              <p className="text-muted-foreground">
                Your saved size: <span className="font-medium text-foreground">{SIZE_LABELS[profile.recommended]}</span>
                <span aria-hidden="true"> · </span>
                <Link
                  href="/size-guide"
                  className="text-accent underline-offset-4 hover:underline"
                  aria-label="Change your saved size"
                >
                  Change
                </Link>
              </p>
            ) : (
              <Link
                href="/size-guide"
                className="group inline-flex items-center gap-1.5 text-accent underline-offset-4 hover:underline"
              >
                <Ruler className="h-3.5 w-3.5" aria-hidden="true" /><PageText id="product.size.link" label="Link">
                Not sure of your size? Find it in 2 minutes
                </PageText><ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            ))}
        </div>

        {selectedSize === "custom" && (
          <p className="rounded-2xl bg-surface-subtle/60 px-4 py-3 text-sm text-muted-foreground">
            {profile
              ? `Your saved widths: ${describeWidths(profile.widths)}. We’ll confirm the fit when we message you.`
              : "We’ll ask for your measurements when we message you about your order."}
          </p>
        )}
      </fieldset>

      {/* Length */}
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-medium text-foreground">Length</legend>
        <div className="grid grid-cols-3 gap-2">
          {AVAILABLE_LENGTHS.map((len) => {
            const isSelected = len === selectedLength;
            return (
              <label key={len} className="relative">
                <input
                  className="peer sr-only"
                  type="radio"
                  name={`${groupId}-length`}
                  value={len}
                  checked={isSelected}
                  onChange={() => {
                    setChosenLength(len);
                    clearFeedback();
                  }}
                />
                <span className={cn(chipBase, isSelected ? chipSelected : chipIdle)}>{len}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Quantity + add to bag */}
      <div className="flex flex-col gap-3 pt-1">
        <div className="flex items-stretch gap-3">
          <div
            role="group"
            aria-label="Quantity"
            className="flex h-13 w-32 shrink-0 items-center justify-between rounded-full border border-border bg-surface px-1.5"
          >
            <button
              type="button"
              aria-label={`Decrease quantity for ${product.name}`}
              disabled={quantity <= 1}
              onClick={() => {
                setQuantity((q) => Math.max(1, q - 1));
                clearFeedback();
              }}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-foreground hover:bg-surface-subtle hover:text-accent disabled:opacity-30"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="font-mono text-sm font-medium text-foreground" aria-live="polite">
              <span className="sr-only">Quantity </span>
              {quantity}
            </span>
            <button
              type="button"
              aria-label={`Increase quantity for ${product.name}`}
              disabled={quantity >= MAX_QUANTITY_PER_LINE}
              onClick={() => {
                setQuantity((q) => Math.min(MAX_QUANTITY_PER_LINE, q + 1));
                clearFeedback();
              }}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-foreground hover:bg-surface-subtle hover:text-accent disabled:opacity-30"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <Button ref={addButtonRef} type="button" variant="primary" size="lg" onClick={handleAddToCart} className="flex-1"><PageText id="product.add" label="Button">
            Add to bag
          </PageText></Button>
        </div>

        <div role="status" aria-live="polite">
          {feedback?.kind === "added" && (
            <div className="flex flex-col gap-3 rounded-2xl border border-success/30 bg-success-subtle/60 p-4 animate-rise">
              <p className="flex items-start gap-2.5 text-sm text-foreground">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success text-background">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
                <span>
                  <span className="font-medium">Added to your bag.</span>{" "}
                  <span className="text-muted-foreground">{feedback.summary}</span>
                </span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button href="/cart" variant="outline" size="md">
                  View bag
                </Button>
                <Button href="/checkout" variant="primary" size="md">
                  Checkout
                </Button>
              </div>
            </div>
          )}
          {feedback?.kind === "size" && <p className="text-sm text-accent">Choose a size to continue.</p>}
          {feedback?.kind === "limit" && (
            <p className="text-sm text-foreground">
              Your bag already has the most we can take for this choice.{" "}
              <Link href="/cart" className="font-medium text-accent underline underline-offset-4">
                Edit bag
              </Link>
            </p>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground sm:text-left"><PageText id="product.custom.text" label="Text">
        Want a different length, your own art or exact sizing?</PageText>{" "}
        <Link href="/custom" className="text-accent underline-offset-4 hover:underline"><PageText id="product.custom.link" label="Link">
          Request a custom set
        </PageText></Link>
      </p>

      {/* Mobile sticky add-to-bag, shown once the main button is out of view. */}
      <div
        className={cn(
          "glass fixed inset-x-0 bottom-0 z-40 border-t border-border px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-transform duration-300 sm:hidden",
          showStickyBar ? "translate-y-0" : "pointer-events-none translate-y-full",
        )}
        aria-hidden={!showStickyBar}
        inert={!showStickyBar}
      >
        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-xs text-muted-foreground">
              {merged.name}
              {sizeLabel ? ` · ${sizeLabel}` : ""}
            </span>
            <span className="font-mono text-sm font-semibold text-foreground">{price}</span>
          </div>
          {feedback?.kind === "added" ? (
            <Button href="/cart" variant="primary" size="md" leftIcon={<Check className="h-4 w-4" aria-hidden="true" />} className="shrink-0 px-5">
              Added · View bag
            </Button>
          ) : (
            <Button type="button" variant="primary" size="md" onClick={handleAddToCart} className="shrink-0 px-6">
              Add to bag
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
