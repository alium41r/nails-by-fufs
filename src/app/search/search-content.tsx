"use client";

import React, { useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { ProductCard } from "@/components/shop/ProductCard";
import { searchProducts, getDiscoveryTags } from "@/lib/search";
import type { CatalogueProduct } from "@/lib/catalogue";
import { Button } from "@/components/ui/Button";
import { Search, X, ArrowRight, SearchX } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Search as you type.
 *
 * Results update on every keystroke from the already-loaded catalogue, and the
 * query is mirrored into `?q=` with `replaceState` so the page can be shared or
 * reloaded. The input is deliberately *not* remounted when the URL changes —
 * that used to drop focus mid-word — instead an outside change to `?q=` (the
 * header search, the back button) is adopted while rendering.
 */
export function SearchContent({ products }: { products: CatalogueProduct[] }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") || "";
  const inputRef = useRef<HTMLInputElement>(null);

  const [inputValue, setInputValue] = useState(urlQuery);
  const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery);

  if (urlQuery !== seenUrlQuery) {
    setSeenUrlQuery(urlQuery);
    if (urlQuery !== inputValue.trim()) setInputValue(urlQuery);
  }

  const query = inputValue.trim();
  const discoveryTags = useMemo(() => getDiscoveryTags(), []);
  const matchingProducts = useMemo(
    () => (query ? searchProducts(products, { query }) : []),
    [query, products],
  );
  const suggestions = useMemo(() => searchProducts(products).slice(0, 4), [products]);

  const writeQuery = (value: string) => {
    const trimmed = value.trim();
    const next = trimmed ? `${pathname}?q=${encodeURIComponent(trimmed)}` : pathname;
    window.history.replaceState(null, "", next);
  };

  const setQuery = (value: string) => {
    setInputValue(value);
    writeQuery(value);
  };

  const clear = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div className="bg-background pb-16 pt-8 sm:pb-24 sm:pt-12">
      <Container size="wide">
        <div className="flex flex-col gap-10 sm:gap-14">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 text-center">
            <div className="flex flex-col gap-2 animate-rise">
              <span className="eyebrow text-accent">Search</span>
              <h1 className="font-display text-4xl font-light tracking-tight text-foreground text-balance sm:text-5xl">
                Find a set
              </h1>
            </div>

            <form
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                writeQuery(inputValue);
                inputRef.current?.blur();
              }}
              className="relative flex w-full items-center"
            >
              <label htmlFor="studio-search" className="sr-only">
                Search press-on sets
              </label>
              <Search className="pointer-events-none absolute left-5 size-5 text-muted-foreground" aria-hidden="true" />
              <input
                ref={inputRef}
                id="studio-search"
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                value={inputValue}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Try “almond”, “glazed” or “cherry”"
                className={cn(
                  "h-14 w-full rounded-full border border-border bg-surface pl-13 pr-14 text-base text-foreground shadow-soft",
                  "placeholder:text-muted-foreground/70 transition-colors [&::-webkit-search-cancel-button]:hidden",
                  "focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                )}
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={clear}
                  aria-label="Clear search"
                  className="absolute right-2 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring cursor-pointer"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </form>

            <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Popular searches">
              {discoveryTags.map((tag) => {
                const isActive = query.toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setQuery(tag)}
                    className={cn(
                      "inline-flex min-h-10 items-center rounded-full border px-4 text-sm transition-colors cursor-pointer",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      isActive
                        ? "border-accent bg-accent-subtle text-accent font-medium"
                        : "border-border bg-surface text-foreground hover:border-accent/50",
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <p className="text-sm text-muted-foreground" aria-live="polite">
              {query
                ? `${matchingProducts.length} ${matchingProducts.length === 1 ? "set" : "sets"} for “${query}”`
                : ""}
            </p>
          </div>

          {query ? (
            matchingProducts.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
                {matchingProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="card mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-6 py-14 text-center">
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-accent-subtle text-accent">
                  <SearchX className="size-5" aria-hidden="true" />
                </span>
                <h2 className="font-display text-2xl font-light text-foreground sm:text-3xl">
                  Nothing for &ldquo;{query}&rdquo; yet
                </h2>
                <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                  Try a shape like Almond or a finish like Glazed — or ask Fufs to make exactly what you have in mind.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Button href="/shop" variant="primary" size="md">
                    Browse all sets
                  </Button>
                  <Button href="/custom" variant="outline" size="md">
                    Request a custom set
                  </Button>
                </div>
              </div>
            )
          ) : (
            suggestions.length > 0 && (
              <section aria-labelledby="search-suggestions" className="flex flex-col gap-6">
                <div className="flex items-end justify-between gap-4">
                  <h2
                    id="search-suggestions"
                    className="font-display text-2xl font-light tracking-tight text-foreground sm:text-3xl"
                  >
                    Featured sets
                  </h2>
                  <Link
                    href="/shop"
                    className="group/all inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span>See all</span>
                    <ArrowRight className="size-4 text-accent transition-transform group-hover/all:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-4 lg:gap-x-8">
                  {suggestions.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            )
          )}
        </div>
      </Container>
    </div>
  );
}
