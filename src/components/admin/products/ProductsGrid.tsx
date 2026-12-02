"use client";

import React, { useState, useTransition } from "react";
import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, CheckSquare, GripVertical, ImageOff, Plus, Search, Star, Trash2, X } from "lucide-react";

import { deleteProducts, reorderProducts } from "@/app/admin/catalogue-lifecycle-actions";
import { announce } from "@/components/admin/orders/toast";
import { StatusPill } from "@/components/admin/ui/primitives";
import { AdminButton, TextInput, adminButtonClass } from "@/components/admin/ui/controls";
import { cn } from "@/lib/utils";
import { SET_FILTERS, type SetFilter, type SetStatus } from "./set-options";

export interface SetRow {
  id: string;
  name: string;
  slug: string;
  featured: boolean;
  collectionId: string | null;
  collectionTitle: string | null;
  priceLabel: string;
  priced: boolean;
  imageUrl: string | null;
  /** True when the shop is showing a sample photo because none was uploaded. */
  isSamplePhoto: boolean;
  status: SetStatus;
}

/**
 * The visual list of sets: a photo grid with one state per set, five filter
 * chips and a search box. "Change order" swaps the grid for a simple list with
 * up/down buttons (and drag on a computer), saved in one go. "Select" turns the
 * cards into checkboxes, with one Delete button for everything picked.
 */
export function ProductsGrid({
  rows,
  counts,
  filter,
  query,
  collection,
  canReorder,
}: {
  rows: SetRow[];
  counts: Record<SetFilter, number>;
  filter: SetFilter;
  query: string;
  collection: { id: string; title: string } | null;
  canReorder: boolean;
}) {
  const [ordering, setOrdering] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const router = useRouter();

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const stopSelecting = () => {
    setSelecting(false);
    setSelected(new Set());
    setDeleteError(null);
  };

  const deleteSelected = () => {
    const ids = rows.filter((row) => selected.has(row.id)).map((row) => row.id);
    if (ids.length === 0) return;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteProducts({ productIds: ids });
      if (!result.ok) {
        setDeleteError(result.error);
        return;
      }
      announce(result.message ?? "Deleted.");
      stopSelecting();
      router.refresh();
    });
  };

  const hrefFor = (patch: { filter?: SetFilter; q?: string; collection?: string }) => {
    const search = new URLSearchParams();
    const nextFilter = patch.filter ?? filter;
    const nextQuery = patch.q ?? query;
    const nextCollection = patch.collection ?? collection?.id ?? "";
    if (nextFilter !== "all") search.set("filter", nextFilter);
    if (nextQuery) search.set("q", nextQuery);
    if (nextCollection) search.set("collection", nextCollection);
    const qs = search.toString();
    return qs ? `/admin/catalogue?${qs}` : "/admin/catalogue";
  };

  if (ordering) {
    return <OrderList rows={rows} onDone={() => setOrdering(false)} />;
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Filters and search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Show sets" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
          {SET_FILTERS.map((option) => {
            const active = filter === option.value;
            return (
              <Link
                key={option.value}
                href={hrefFor({ filter: option.value })}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors",
                  active
                    ? "border-accent bg-accent-subtle text-accent"
                    : "border-border bg-surface text-muted-foreground hover:border-accent/50 hover:text-foreground",
                )}
              >
                {option.label}
                <span className={cn("text-xs tabular-nums", active ? "text-accent/80" : "text-muted-foreground/70")}>
                  {counts[option.value]}
                </span>
              </Link>
            );
          })}
        </nav>

        <Form action="/admin/catalogue" className="flex w-full items-center gap-2 lg:w-80">
          {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
          {collection && <input type="hidden" name="collection" value={collection.id} />}
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground/70"
            />
            <TextInput
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search sets"
              aria-label="Search sets by name or collection"
              className="h-11 rounded-full pl-10"
            />
          </div>
          {query && (
            <Link href={hrefFor({ q: "" })} className={adminButtonClass("ghost", "sm")}>
              Clear
            </Link>
          )}
        </Form>
      </div>

      {(collection || canReorder || rows.length > 0) && !selecting && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {collection ? (
            <Link
              href={hrefFor({ collection: "" })}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-surface-subtle px-3 text-[13px] text-foreground transition-colors hover:bg-accent-subtle"
            >
              In {collection.title}
              <X className="size-3.5" aria-hidden="true" />
              <span className="sr-only">— show all collections</span>
            </Link>
          ) : (
            <span />
          )}
          <span className="flex items-center gap-1">
            {canReorder && rows.length > 1 && (
              <AdminButton size="sm" variant="ghost" onClick={() => setOrdering(true)}>
                <GripVertical className="size-4" aria-hidden="true" />
                Change order
              </AdminButton>
            )}
            {rows.length > 0 && (
              <AdminButton size="sm" variant="ghost" onClick={() => setSelecting(true)}>
                <CheckSquare className="size-4" aria-hidden="true" />
                Select
              </AdminButton>
            )}
          </span>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
          <p className="text-base font-medium text-foreground">
            {query
              ? `No sets match “${query}”`
              : filter === "attention"
                ? "Nothing needs your attention"
                : filter === "archived"
                  ? "Nothing archived"
                  : "No sets here yet"}
          </p>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            {query
              ? "Try another word, or clear the search."
              : filter === "attention"
                ? "Every set in the shop has a photo and a price."
                : filter === "archived"
                  ? "Sets you archive are kept here and can be brought back."
                  : "Add your first set — it only takes a photo, a name and a price."}
          </p>
          {!query && filter !== "attention" && filter !== "archived" && (
            <Link href="/admin/products/new" className={cn(adminButtonClass("primary"), "mt-1")}>
              <Plus className="size-4" aria-hidden="true" />
              Add a set
            </Link>
          )}
        </div>
      ) : (
        <ul
          className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5", selecting && "pb-28")}
          aria-label={selecting ? "Tap sets to select them" : undefined}
        >
          {rows.map((row) => (
            <li key={row.id}>
              {selecting ? (
                <SetCard row={row} selected={selected.has(row.id)} onToggle={() => toggle(row.id)} />
              ) : (
                <SetCard row={row} />
              )}
            </li>
          ))}
        </ul>
      )}

      {selecting && (
        <div
          role="toolbar"
          aria-label="Selected sets"
          className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 px-3 lg:bottom-6 lg:left-64 lg:px-8"
        >
          <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface/95 p-2.5 pl-4 shadow-lift backdrop-blur">
            <span className="mr-auto text-sm font-semibold tabular-nums" aria-live="polite">
              {selected.size === 0 ? "Tap sets to select" : `${selected.size} selected`}
            </span>
            <AdminButton
              size="sm"
              variant="ghost"
              disabled={deleting}
              onClick={() =>
                setSelected(selected.size === rows.length ? new Set() : new Set(rows.map((row) => row.id)))
              }
            >
              {selected.size === rows.length ? "Clear" : "Select all"}
            </AdminButton>
            <AdminButton size="sm" variant="ghost" onClick={stopSelecting} disabled={deleting}>
              Cancel
            </AdminButton>
            <button
              type="button"
              onClick={deleteSelected}
              disabled={deleting || selected.size === 0}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-danger px-4 sm:min-h-9 sm:w-auto sm:rounded-md text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {deleting ? "Deleting…" : selected.size > 0 ? `Delete ${selected.size}` : "Delete"}
            </button>
            {deleteError && (
              <p role="alert" className="basis-full rounded-xl bg-danger-subtle p-2.5 text-sm text-danger">
                {deleteError}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SetCard({ row, selected, onToggle }: { row: SetRow; selected?: boolean; onToggle?: () => void }) {
  const selectable = Boolean(onToggle);
  const className = cn(
    "group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-surface text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
    selected ? "border-danger ring-2 ring-danger" : "border-border hover:border-accent/50",
  );
  const body = <SetCardBody row={row} selectable={selectable} selected={Boolean(selected)} />;
  if (selectable) {
    return (
      <button type="button" onClick={onToggle} aria-pressed={selected} className={className}>
        {body}
      </button>
    );
  }
  return (
    <Link href={`/admin/products/${row.id}`} className={className}>
      {body}
    </Link>
  );
}

function SetCardBody({ row, selectable, selected }: { row: SetRow; selectable: boolean; selected: boolean }) {
  return (
    <>
      <span className="relative block aspect-[4/5] overflow-hidden bg-surface-subtle">
        {row.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Storage / local reference URL
          <img
            src={row.imageUrl}
            alt=""
            loading="lazy"
            className={cn(
              "h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]",
              (row.status.state === "hidden" || row.status.state === "archived") && "opacity-60",
            )}
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-muted-foreground/50">
            <ImageOff className="size-6" aria-hidden="true" />
          </span>
        )}
        <span className="absolute top-2 left-2">
          <StatusPill tone={row.status.tone} className="shadow-sm">
            {row.status.label}
          </StatusPill>
        </span>
        {selectable && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-2 right-2 inline-flex size-7 items-center justify-center rounded-full border-2 shadow-sm",
              selected ? "border-danger bg-danger text-background" : "border-white/80 bg-black/25",
            )}
          >
            {selected && <Check className="size-4" strokeWidth={3} />}
          </span>
        )}
        {!selectable && row.featured && row.status.state !== "archived" && (
          <span
            className="absolute top-2 right-2 inline-flex size-7 items-center justify-center rounded-full bg-surface/90 text-accent shadow-sm"
            title="Shown on the homepage"
          >
            <Star className="size-3.5 fill-current" aria-hidden="true" />
            <span className="sr-only">Shown on the homepage</span>
          </span>
        )}
        {row.isSamplePhoto && (
          <span className="absolute right-2 bottom-2 left-2 rounded-full bg-surface/90 px-2 py-1 text-center text-[11px] text-muted-foreground shadow-sm">
            Sample photo
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col gap-0.5 p-3">
        <span className="line-clamp-2 text-sm font-medium leading-snug text-foreground">{row.name}</span>
        <span className={cn("text-sm tabular-nums", row.priced ? "text-foreground/80" : "text-muted-foreground")}>
          {row.priceLabel}
        </span>
        <span className="truncate text-xs text-muted-foreground">{row.collectionTitle ?? "No collection"}</span>
      </span>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Order mode                                                                  */
/* -------------------------------------------------------------------------- */

function OrderList({ rows, onDone }: { rows: SetRow[]; onDone: () => void }) {
  const router = useRouter();
  const [order, setOrder] = useState(() => rows.map((row) => row.id));
  const [dragId, setDragId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const byId = new Map(rows.map((row) => [row.id, row]));
  const dirty = order.join(",") !== rows.map((row) => row.id).join(",");

  const move = (id: string, to: number) => {
    setOrder((current) => {
      const from = current.indexOf(id);
      if (from === -1 || to < 0 || to >= current.length || from === to) return current;
      const next = [...current];
      next.splice(from, 1);
      next.splice(to, 0, id);
      return next;
    });
  };

  const save = () => {
    setError(null);
    startTransition(async () => {
      const result = await reorderProducts({ productIds: order });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
      onDone();
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">Change the order</h2>
        <p className="text-sm text-muted-foreground">
          This is the order customers see in the shop. Use the arrows, or drag on a computer.
        </p>
      </div>

      <ol className="flex flex-col gap-2">
        {order.map((id, index) => {
          const row = byId.get(id);
          if (!row) return null;
          return (
            <li
              key={id}
              draggable
              onDragStart={() => setDragId(id)}
              onDragEnd={() => setDragId(null)}
              onDragOver={(event) => {
                if (dragId && dragId !== id) event.preventDefault();
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragId) move(dragId, index);
                setDragId(null);
              }}
              className={cn(
                "flex items-center gap-3 rounded-2xl border border-border bg-surface p-2 pr-2.5",
                dragId === id && "opacity-50",
              )}
            >
              <GripVertical className="hidden size-4 shrink-0 cursor-grab text-muted-foreground/60 sm:block" aria-hidden="true" />
              <span className="w-6 shrink-0 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</span>
              <span className="relative aspect-[4/5] w-10 shrink-0 overflow-hidden rounded-lg bg-surface-subtle">
                {row.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- Storage / local reference URL
                  <img src={row.imageUrl} alt="" className="h-full w-full object-cover" />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{row.name}</span>
              <button
                type="button"
                onClick={() => move(id, index - 1)}
                disabled={index === 0}
                aria-label={`Move ${row.name} up`}
                className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground disabled:opacity-30"
              >
                <ArrowUp className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => move(id, index + 1)}
                disabled={index === order.length - 1}
                aria-label={`Move ${row.name} down`}
                className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground disabled:opacity-30"
              >
                <ArrowDown className="size-4" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>

      {error && (
        <p role="alert" className="rounded-xl bg-danger-subtle p-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border">
        <AdminButton variant="ghost" onClick={onDone} disabled={pending}>
          Cancel
        </AdminButton>
        <AdminButton variant="primary" onClick={save} disabled={pending || !dirty}>
          {pending ? "Saving…" : "Save order"}
        </AdminButton>
      </div>
    </div>
  );
}
