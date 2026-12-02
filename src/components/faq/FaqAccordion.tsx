"use client";

import React, { useId, useMemo, useState } from "react";
import type { FaqCategoryContent, FaqItemContent } from "@/lib/site-content-schema";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import { ChevronDown, Search, Sparkles, X } from "lucide-react";
import { StudioContent } from "@/components/studio/StudioContent";
import { cn } from "@/lib/utils";

/**
 * The Help page's question list: search as you type, category chips, accordion.
 *
 * Items, categories and the closing note are owner-managed (`page.faq`), so the
 * category ids are compared as plain strings and an owner-added category just
 * works. A category with no questions is hidden, and an "All" chip is always
 * present even if the stored list forgot one.
 *
 * Open state is tracked per item as an explicit `true` / `false` once the
 * visitor touches it. Untouched items follow a default: the first question is
 * open when browsing, and the first three matches are open while searching, so
 * a search shows answers straight away.
 */
export function FaqAccordion({
  items,
  categories,
  footerNote,
  whatsappHref,
}: {
  items: FaqItemContent[];
  categories: FaqCategoryContent[];
  footerNote: string;
  /** Pre-built wa.me link for "still stuck?" — omitted when there is no number. */
  whatsappHref?: string | null;
}) {
  const searchId = useId();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({});

  const chips = useMemo(() => {
    const used = new Set(items.map((item) => item.category));
    const withItems = categories.filter((cat) => cat.id !== "all" && used.has(cat.id));
    const all = categories.find((cat) => cat.id === "all") ?? { id: "all", label: "All" };
    return [all, ...withItems];
  }, [categories, items]);

  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searching = tokens.length > 0;

  const filteredItems = items.filter((item) => {
    if (selectedCategory !== "all" && item.category !== selectedCategory) return false;
    if (!searching) return true;
    const haystack = `${item.question} ${item.answer}`.toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });

  const isOpen = (id: string, index: number) => {
    const explicit = openItems[id];
    if (explicit !== undefined) return explicit;
    return searching ? index < 3 : index === 0 && selectedCategory === "all";
  };

  const toggleItem = (id: string, index: number) => {
    setOpenItems((prev) => ({ ...prev, [id]: !isOpen(id, index) }));
  };

  const onQueryChange = (value: string) => {
    setQuery(value);
    // A new search starts from the defaults, not from what was open before.
    setOpenItems({});
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 text-left">
      {/* Search */}
      <div className="relative flex items-center">
        <label htmlFor={searchId} className="sr-only">
          Search questions
        </label>
        <Search className="pointer-events-none absolute left-5 size-5 text-muted-foreground" aria-hidden="true" />
        <input
          id={searchId}
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search — e.g. sizing, glue, delivery"
          className={cn(
            "h-14 w-full rounded-full border border-border bg-surface pl-13 pr-14 text-base text-foreground shadow-soft",
            "placeholder:text-muted-foreground/70 [&::-webkit-search-cancel-button]:hidden",
            "focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          )}
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label="Clear search"
            className="absolute right-2 inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring cursor-pointer"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Category chips */}
      {chips.length > 2 && (
        <div
          className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
          role="group"
          aria-label="Question topics"
        >
          {chips.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setOpenItems({});
                }}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm transition-colors cursor-pointer",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  isSelected
                    ? "border-accent bg-accent-subtle text-accent font-medium"
                    : "border-border bg-surface text-foreground hover:border-accent/50",
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {searching ? `${filteredItems.length} ${filteredItems.length === 1 ? "answer" : "answers"} found` : ""}
      </p>

      {/* Accordion */}
      {filteredItems.length > 0 ? (
        <div className="flex flex-col gap-3">
          {filteredItems.map((item, index) => {
            const open = isOpen(item.id, index);
            const contentId = `faq-content-${item.id}`;
            const headerId = `faq-header-${item.id}`;

            return (
              <div
                key={item.id}
                className={cn(
                  "rounded-2xl border bg-surface transition-colors duration-200",
                  open ? "border-accent/40" : "border-border hover:border-accent/30",
                )}
              >
                <h3>
                  <button
                    id={headerId}
                    type="button"
                    aria-expanded={open}
                    aria-controls={contentId}
                    onClick={() => toggleItem(item.id, index)}
                    className="flex min-h-14 w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-6 cursor-pointer select-none"
                  >
                    <span className="font-display text-lg font-normal leading-snug text-foreground sm:text-xl">
                      <StudioContent target={{ key: "page.faq", field: `items.${items.indexOf(item)}.question`, label: "Question" }}>{item.question}</StudioContent>
                    </span>
                    <span
                      className={cn(
                        "inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition-[transform,background-color,color,border-color] duration-200",
                        open
                          ? "rotate-180 border-accent/40 bg-accent-subtle text-accent"
                          : "border-border text-muted-foreground",
                      )}
                      aria-hidden="true"
                    >
                      <ChevronDown className="size-4" />
                    </span>
                  </button>
                </h3>

                <div
                  id={contentId}
                  role="region"
                  aria-labelledby={headerId}
                  hidden={!open}
                  className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground animate-fade sm:px-6 sm:text-base"
                >
                  <p className="max-w-2xl"><StudioContent target={{ key: "page.faq", field: `items.${items.indexOf(item)}.answer`, label: "Answer" }}>{item.answer}</StudioContent></p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
          <h3 className="font-display text-2xl font-light text-foreground">
            {searching ? <>No answers for &ldquo;{query.trim()}&rdquo;</> : "No questions here yet"}
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            Try another word, or just ask — Fufs is happy to help.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {searching && (
              <button
                type="button"
                onClick={() => onQueryChange("")}
                className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-xs font-medium uppercase tracking-[0.14em] text-foreground transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring cursor-pointer"
              >
                Clear search
              </button>
            )}
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-xs font-medium uppercase tracking-[0.14em] text-accent-foreground shadow-soft transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <WhatsAppIcon className="size-4" />
                Ask on WhatsApp
              </a>
            )}
          </div>
        </div>
      )}

      {footerNote && (
        <div className="flex items-start gap-2 px-1 text-xs text-muted-foreground sm:text-sm">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />
          <span>{footerNote}</span>
        </div>
      )}
    </div>
  );
}
