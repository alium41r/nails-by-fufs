"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { ProductCard } from "@/components/shop/ProductCard";
import type { CatalogueCollection, CatalogueProduct } from "@/lib/catalogue";
import { searchProducts, getAvailableShapes, getAvailableLengths } from "@/lib/search";
import { Button } from "@/components/ui/Button";
import { Sparkles, X, SlidersHorizontal, SearchX } from "lucide-react";
import { cn } from "@/lib/utils";
import { PageText } from "@/components/studio/InlineEdit";

type SortKey = "featured" | "newest" | "name";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "name", label: "A–Z" },
];

/** "The Core Edit — Season 01" reads as "Season 01" on a chip. */
function shortCollectionName(title: string): string {
  return title.split("—").at(-1)?.trim() || title;
}

const chipClass = (selected: boolean) =>
  cn(
    "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-4 text-sm transition-colors duration-150 cursor-pointer select-none",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    selected
      ? "border-accent bg-accent-subtle text-accent font-medium"
      : "border-border bg-surface text-foreground hover:border-accent/50",
  );

function OptionGroup({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="pb-3 text-sm font-medium text-foreground">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={chipClass(selected)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * The "Filter" sheet: shape, length and sort in one calm panel.
 *
 * A bottom sheet on phones, a side panel from `sm` up. Choices apply as they are
 * tapped (the grid behind updates live), so the footer button only closes the
 * sheet and says how many sets are showing. Escape, the backdrop and the close
 * button all dismiss it, focus moves into the panel on open and back to the
 * trigger on close, and Tab is kept inside while it is open.
 */
function FilterSheet({
  open,
  onClose,
  shapes,
  lengths,
  shape,
  length,
  sort,
  resultCount,
  onChange,
  onClear,
}: {
  open: boolean;
  onClose: () => void;
  shapes: string[];
  lengths: string[];
  shape: string;
  length: string;
  sort: SortKey;
  resultCount: number;
  onChange: (updates: Record<string, string | null>) => void;
  onClear: () => void;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const activeCount = (shape !== "all" ? 1 : 0) + (length !== "all" ? 1 : 0) + (sort !== "featured" ? 1 : 0);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end">
      <div className="absolute inset-0 bg-black/45 animate-fade" aria-hidden="true" onClick={onClose} />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-border bg-background shadow-lift animate-sheet",
          "sm:max-h-none sm:w-[400px] sm:rounded-none sm:rounded-l-3xl sm:animate-fade",
        )}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-border sm:hidden" aria-hidden="true" />

        <div className="flex items-center justify-between gap-4 px-5 pb-2 pt-3 sm:px-6 sm:pt-6">
          <h2 id={titleId} className="font-display text-2xl font-light text-foreground">
            Filter &amp; sort
          </h2>
          <button
            type="button"
            onClick={onClose}
            data-autofocus
            aria-label="Close filters"
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring cursor-pointer"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-7 overflow-y-auto px-5 pb-6 pt-2 sm:px-6">
          {shapes.length > 0 && (
            <OptionGroup
              legend="Shape"
              value={shape}
              onChange={(value) => onChange({ shape: value })}
              options={[{ value: "all", label: "Any shape" }, ...shapes.map((s) => ({ value: s, label: s }))]}
            />
          )}
          {lengths.length > 0 && (
            <OptionGroup
              legend="Length"
              value={length}
              onChange={(value) => onChange({ length: value })}
              options={[{ value: "all", label: "Any length" }, ...lengths.map((l) => ({ value: l, label: l }))]}
            />
          )}
          <OptionGroup
            legend="Sort by"
            value={sort}
            onChange={(value) => onChange({ sort: value })}
            options={SORT_OPTIONS}
          />
        </div>

        <div className="flex items-center gap-3 border-t border-border px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
          <Button
            type="button"
            variant="ghost"
            size="md"
            onClick={onClear}
            disabled={activeCount === 0}
            className="shrink-0"
          >
            Clear
          </Button>
          <Button type="button" variant="primary" size="md" fullWidth onClick={onClose}>
            Show {resultCount} {resultCount === 1 ? "set" : "sets"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ShopContent({
  products,
  collections,
}: {
  products: CatalogueProduct[];
  collections: CatalogueCollection[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sheetOpen, setSheetOpen] = useState(false);

  // Active filters and sort live in the URL, so a filtered view can be shared.
  const selectedCollection = searchParams.get("collection") || "all";
  const selectedShape = searchParams.get("shape") || "all";
  const selectedLength = searchParams.get("length") || "all";
  const sortParam = searchParams.get("sort");
  const sortBy: SortKey = sortParam === "newest" || sortParam === "name" ? sortParam : "featured";

  const availableShapes = useMemo(() => getAvailableShapes(products).filter(Boolean), [products]);
  const availableLengths = useMemo(() => getAvailableLengths(products).filter(Boolean), [products]);

  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(window.location.search);
    Object.entries(updates).forEach(([key, value]) => {
      if (!value || value === "all" || (key === "sort" && value === "featured")) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });
    const queryString = params.toString();
    window.history.replaceState(null, "", `${pathname}${queryString ? `?${queryString}` : ""}`);
  };

  const filteredProducts = useMemo(
    () =>
      searchProducts(products, {
        collection: selectedCollection,
        shape: selectedShape,
        length: selectedLength,
        sortBy,
      }),
    [products, selectedCollection, selectedShape, selectedLength, sortBy],
  );

  const sheetFilterCount = (selectedShape !== "all" ? 1 : 0) + (selectedLength !== "all" ? 1 : 0);
  const hasActiveFilters = selectedCollection !== "all" || sheetFilterCount > 0;

  const clearSheetFilters = () => updateParams({ shape: null, length: null, sort: null });
  const clearAll = () => updateParams({ collection: null, shape: null, length: null });

  const activePills = [
    selectedShape !== "all" && { key: "shape", label: selectedShape },
    selectedLength !== "all" && { key: "length", label: selectedLength },
  ].filter(Boolean) as { key: string; label: string }[];

  const countLabel = `${filteredProducts.length} ${filteredProducts.length === 1 ? "set" : "sets"}`;

  return (
    <div className="bg-background pb-16 pt-8 sm:pb-24 sm:pt-12">
      <Container size="wide">
        <div className="flex flex-col gap-6 sm:gap-8">
          <header className="flex flex-col gap-2 animate-rise">
            <span className="eyebrow text-accent"><PageText id="shop.hero.eyebrow" label="Eyebrow">Ready to wear</PageText></span>
            <h1 className="font-display text-4xl font-light tracking-tight text-foreground text-balance sm:text-5xl lg:text-6xl"><PageText id="shop.hero.title" label="Title">
              Shop press-on nails
            </PageText></h1>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base"><PageText id="shop.hero.text" label="Intro">
              Every set is painted by hand and made in your size.
            </PageText></p>
          </header>

          {/* Collections row + Filter trigger */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div
                className="no-scrollbar -mx-4 flex min-w-0 flex-1 snap-x scroll-px-4 gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:scroll-px-0 sm:px-0"
                role="group"
                aria-label="Collections"
              >
                <button
                  type="button"
                  aria-pressed={selectedCollection === "all"}
                  onClick={() => updateParams({ collection: "all" })}
                  className={cn(chipClass(selectedCollection === "all"), "snap-start")}
                >
                  All sets
                </button>
                {collections.map((col) => (
                  <button
                    key={col.slug}
                    type="button"
                    aria-pressed={selectedCollection === col.slug}
                    onClick={() => updateParams({ collection: col.slug })}
                    className={cn(chipClass(selectedCollection === col.slug), "snap-start")}
                  >
                    {shortCollectionName(col.title)}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-haspopup="dialog"
                className={cn(chipClass(sheetFilterCount > 0 || sortBy !== "featured"), "hidden sm:inline-flex")}
              >
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                <span>Filter</span>
                {sheetFilterCount > 0 && (
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground">
                    {sheetFilterCount}
                  </span>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {countLabel}
                </p>
                {activePills.map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => updateParams({ [pill.key]: null })}
                    aria-label={`Remove ${pill.label} filter`}
                    className="inline-flex min-h-8 items-center gap-1 rounded-full bg-surface-subtle px-3 text-xs text-foreground transition-colors hover:bg-accent-subtle hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring cursor-pointer"
                  >
                    {pill.label}
                    <X className="size-3" aria-hidden="true" />
                  </button>
                ))}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="min-h-8 rounded-full px-1 text-xs text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring cursor-pointer"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                aria-haspopup="dialog"
                className={cn(chipClass(sheetFilterCount > 0 || sortBy !== "featured"), "sm:hidden")}
              >
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                <span>Filter</span>
                {sheetFilterCount > 0 && (
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground">
                    {sheetFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
              {filteredProducts.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 4} />
              ))}
            </div>
          ) : (
            <div className="card flex flex-col items-center gap-4 px-6 py-16 text-center sm:py-20">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-accent-subtle text-accent">
                <SearchX className="size-5" aria-hidden="true" />
              </span>
              <h2 className="font-display text-2xl font-light text-foreground sm:text-3xl"><PageText id="shop.empty.title" label="Title">
                No sets match those filters
              </PageText></h2>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground"><PageText id="shop.empty.text" label="Text">
                Try a different shape or length — or ask Fufs to make one just for you.
              </PageText></p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button variant="primary" size="md" onClick={clearAll}><PageText id="shop.empty.all" label="Button">
                  Show all sets
                </PageText></Button>
                <Button href="/custom" variant="outline" size="md"><PageText id="shop.empty.custom" label="Button">
                  Request a custom set
                </PageText></Button>
              </div>
            </div>
          )}

          {/* Custom set banner */}
          <section
            aria-labelledby="custom-banner-heading"
            className="relative mt-8 overflow-hidden rounded-3xl border border-border bg-surface-subtle/60 p-6 sm:mt-12 sm:p-10"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent/15 blur-3xl"
            />
            <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
              <div className="flex max-w-lg flex-col gap-2">
                <span className="inline-flex items-center gap-1.5 eyebrow text-accent">
                  <Sparkles className="size-3.5" aria-hidden="true" /><PageText id="shop.banner.eyebrow" label="Eyebrow">
                  Custom sets
                </PageText></span>
                <h2
                  id="custom-banner-heading"
                  className="font-display text-2xl font-light tracking-tight text-foreground text-balance sm:text-3xl"
                ><PageText id="shop.banner.title" label="Title">
                  Looking for a custom concept?
                </PageText></h2>
                <p className="text-sm leading-relaxed text-muted-foreground"><PageText id="shop.banner.text" label="Text">
                  Share your idea, colours or a photo, and Fufs will design a set just for you.
                </PageText></p>
              </div>
              <Button href="/custom" variant="primary" size="md" className="shrink-0"><PageText id="shop.banner.button" label="Button">
                Request a custom set
              </PageText></Button>
            </div>
          </section>
        </div>
      </Container>

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        shapes={availableShapes}
        lengths={availableLengths}
        shape={selectedShape}
        length={selectedLength}
        sort={sortBy}
        resultCount={filteredProducts.length}
        onChange={updateParams}
        onClear={clearSheetFilters}
      />
    </div>
  );
}
