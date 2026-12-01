"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ImageOff, Plus, Star } from "lucide-react";

import { createCollection, reorderCollections } from "@/app/admin/catalogue-lifecycle-actions";
import { StatusPill, type StatusTone } from "@/components/admin/ui/primitives";
import { AdminButton, Field, TextInput } from "@/components/admin/ui/controls";
import { cn } from "@/lib/utils";

export interface CollectionRow {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  isActive: boolean;
  featured: boolean;
  archived: boolean;
  coverUrl: string | null;
  productCount: number;
}

function collectionState(row: CollectionRow): { label: string; tone: StatusTone } {
  if (row.archived) return { label: "Archived", tone: "neutral" };
  if (!row.isActive) return { label: "Hidden", tone: "neutral" };
  return { label: "Live", tone: "positive" };
}

/**
 * Collections: cover cards, a one-field "New collection" form and a simple
 * up/down order. Archived collections are tucked away at the bottom.
 */
export function CollectionsGrid({ rows }: { rows: CollectionRow[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [ordering, setOrdering] = useState(false);
  const [order, setOrder] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const active = rows.filter((row) => !row.archived);
  const archived = rows.filter((row) => row.archived);
  const byId = new Map(rows.map((row) => [row.id, row]));

  const create = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createCollection({ title });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.id) router.push(`/admin/collections/${result.id}`);
      else router.refresh();
    });
  };

  const move = (id: string, to: number) =>
    setOrder((current) => {
      const from = current.indexOf(id);
      if (from === -1 || to < 0 || to >= current.length) return current;
      const next = [...current];
      next.splice(from, 1);
      next.splice(to, 0, id);
      return next;
    });

  const saveOrder = () => {
    setError(null);
    startTransition(async () => {
      const result = await reorderCollections({ collectionIds: order });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOrdering(false);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
          Collections group your sets in the shop. A hidden collection hides the sets inside it too.
        </p>
        <div className="flex items-center gap-2">
          {!ordering && active.length > 1 && (
            <AdminButton
              size="sm"
              variant="ghost"
              onClick={() => {
                setOrder(active.map((row) => row.id));
                setOrdering(true);
              }}
            >
              Change order
            </AdminButton>
          )}
          {!adding && !ordering && (
            <AdminButton variant="primary" onClick={() => setAdding(true)}>
              <Plus className="size-4" aria-hidden="true" />
              New collection
            </AdminButton>
          )}
        </div>
      </div>

      {adding && (
        <form onSubmit={create} className="flex flex-col gap-4 rounded-2xl border border-accent/40 bg-surface p-4 sm:p-5">
          <Field label="Collection name" htmlFor="new-collection-title" hint="You can add a cover photo and description next.">
            <TextInput
              id="new-collection-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
              autoFocus
              maxLength={200}
              placeholder="e.g. Winter Velvets"
            />
          </Field>
          <div className="flex items-center gap-2">
            <AdminButton type="submit" variant="primary" disabled={pending || title.trim().length === 0}>
              {pending ? "Adding…" : "Add collection"}
            </AdminButton>
            <AdminButton type="button" variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </AdminButton>
          </div>
        </form>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-danger-subtle p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {ordering ? (
        <div className="flex flex-col gap-3">
          <ol className="flex flex-col gap-2">
            {order.map((id, index) => {
              const row = byId.get(id);
              if (!row) return null;
              return (
                <li key={id} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-2 pr-2.5">
                  <span className="w-6 shrink-0 text-center text-xs tabular-nums text-muted-foreground">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{row.title}</span>
                  <button
                    type="button"
                    onClick={() => move(id, index - 1)}
                    disabled={index === 0}
                    aria-label={`Move ${row.title} up`}
                    className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-subtle hover:text-foreground disabled:opacity-30"
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(id, index + 1)}
                    disabled={index === order.length - 1}
                    aria-label={`Move ${row.title} down`}
                    className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-subtle hover:text-foreground disabled:opacity-30"
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="flex justify-end gap-2">
            <AdminButton variant="ghost" onClick={() => setOrdering(false)} disabled={pending}>
              Cancel
            </AdminButton>
            <AdminButton variant="primary" onClick={saveOrder} disabled={pending}>
              {pending ? "Saving…" : "Save order"}
            </AdminButton>
          </div>
        </div>
      ) : active.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
          No collections yet. Add one to group your sets in the shop.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {active.map((row) => (
            <li key={row.id}>
              <CollectionCard row={row} />
            </li>
          ))}
        </ul>
      )}

      {archived.length > 0 && !ordering && (
        <details className="group rounded-2xl border border-border bg-surface">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-sm font-medium text-foreground">
            Archived collections ({archived.length})
            <span aria-hidden="true" className="text-muted-foreground transition-transform group-open:rotate-180">⌄</span>
          </summary>
          <ul className="grid grid-cols-1 gap-3 border-t border-border p-3 sm:grid-cols-2 lg:grid-cols-3">
            {archived.map((row) => (
              <li key={row.id}>
                <CollectionCard row={row} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function CollectionCard({ row }: { row: CollectionRow }) {
  const state = collectionState(row);
  return (
    <Link
      href={`/admin/collections/${row.id}`}
      className="group flex h-full gap-3 overflow-hidden rounded-2xl border border-border bg-surface p-2.5 transition-colors hover:border-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span className="relative aspect-[3/2] w-28 shrink-0 overflow-hidden rounded-xl bg-surface-subtle sm:w-32">
        {row.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Storage / local reference URL
          <img
            src={row.coverUrl}
            alt=""
            loading="lazy"
            className={cn("h-full w-full object-cover", !row.isActive && "opacity-60")}
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-muted-foreground/50">
            <ImageOff className="size-5" aria-hidden="true" />
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 py-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium text-foreground">{row.title}</span>
          {row.featured && !row.archived && (
            <Star className="size-3.5 shrink-0 fill-current text-accent" aria-label="On the homepage" />
          )}
        </span>
        <span className="text-xs text-muted-foreground">
          {row.productCount} set{row.productCount === 1 ? "" : "s"}
        </span>
        <span>
          <StatusPill tone={state.tone}>{state.label}</StatusPill>
        </span>
      </span>
    </Link>
  );
}
