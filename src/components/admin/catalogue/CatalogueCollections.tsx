"use client";

import React, { useState, useTransition } from "react";
import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImageOff, Pencil } from "lucide-react";

import {
  archiveCollection,
  bulkUpdateCollections,
  restoreCollection,
} from "@/app/admin/catalogue-lifecycle-actions";
import { CatalogueCreateCollection } from "./CatalogueCreate";
import { AdminEmptyState, AdminToolbar, StatusPill, type StatusTone } from "@/components/admin/ui/primitives";
import { AdminButton, MenuItem, RowActionsMenu, TextInput, adminButtonClass } from "@/components/admin/ui/controls";
import { cn } from "@/lib/utils";
import { publicImageUrl } from "@/lib/catalogue";
import { collectionReferencePhoto } from "@/lib/nail-photography";
import type { CatalogueCollectionRow } from "@/app/admin/catalogue/page";

/**
 * The collections list.
 *
 * Same shape and rules as the product list — one thumbnail, one identity, one
 * status, one `···` menu — because collections are the same kind of thing to
 * manage and should not need a second mental model.
 *
 * Collections carry one extra consequence worth surfacing: hiding a collection
 * hides every product inside it. That is stated once, on the status itself, rather
 * than repeated as a warning on every row.
 */
function primaryStatus(row: CatalogueCollectionRow): { label: string; tone: StatusTone; title?: string } {
  if (row.archived) {
    return { label: "Archived", tone: "neutral", title: "Hidden from the storefront, along with its products." };
  }
  if (!row.isActive) {
    return {
      label: "Hidden",
      tone: "attention",
      title: "Not published: this collection and every product inside it are hidden from the storefront.",
    };
  }
  if (row.productCount === 0) return { label: "Empty", tone: "neutral" };
  return { label: "Live", tone: "positive" };
}

export function CatalogueCollections({
  collections,
  query,
}: {
  collections: CatalogueCollectionRow[];
  query: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; message: string } | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const run = (operation: () => Promise<{ ok: boolean; message?: string; error?: string }>) => {
    setNotice(null);
    startTransition(async () => {
      const result = await operation();
      if (result.ok) {
        setNotice({ kind: "ok", message: result.message ?? "Saved." });
        setSelected([]);
        router.refresh();
      } else {
        setNotice({ kind: "error", message: result.error ?? "That could not be done." });
      }
    });
  };

  const needle = query.toLowerCase();
  const visible = needle
    ? collections.filter(
        (row) =>
          row.title.toLowerCase().includes(needle) || row.slug.toLowerCase().includes(needle),
      )
    : collections;

  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );

  return (
    <div className="flex flex-col gap-4">
      {notice && (
        <p
          role={notice.kind === "error" ? "alert" : "status"}
          className={cn(
            "rounded-lg border p-3.5 text-[13px]",
            notice.kind === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300",
          )}
        >
          {notice.message}
        </p>
      )}

      <AdminToolbar
        search={
          <Form action="/admin/catalogue" className="flex items-center gap-2">
            <input type="hidden" name="tab" value="collections" />
            <TextInput
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search collections"
              aria-label="Search collections"
            />
            <AdminButton type="submit" size="sm">Search</AdminButton>
            {query && (
              <Link
                href="/admin/catalogue?tab=collections"
                className="shrink-0 text-[13px] text-muted-foreground hover:text-foreground"
              >
                Clear
              </Link>
            )}
          </Form>
        }
        primaryAction={
          <AdminButton variant="primary" onClick={() => setCreating(true)}>
            Add collection
          </AdminButton>
        }
      />

      {creating && <CatalogueCreateCollection onClose={() => setCreating(false)} />}

      {selected.length > 0 && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface px-3 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2 sm:px-4">
          <div className="flex items-center justify-between gap-2 sm:contents">
            <span className="text-[13px] font-medium text-foreground">{selected.length} selected</span>
            <button
              type="button"
              onClick={() => setSelected([])}
              className="text-[13px] text-muted-foreground transition-colors hover:text-foreground sm:order-last sm:ml-auto"
            >
              Clear
            </button>
          </div>
          <span className="hidden h-4 w-px bg-border sm:block" aria-hidden="true" />
          <div className="grid grid-cols-2 gap-2 sm:contents">
            {(
              [
                ["activate", "Publish"],
                ["deactivate", "Unpublish"],
                ["feature", "Feature"],
              ] as const
            ).map(([action, label]) => (
              <AdminButton
                key={action}
                size="sm"
                disabled={pending}
                onClick={() => run(() => bulkUpdateCollections({ collectionIds: selected, action }))}
              >
                {label}
              </AdminButton>
            ))}
            <AdminButton
              size="sm"
              variant="attention"
              disabled={pending}
              onClick={() => {
                if (
                  !window.confirm(
                    `Archive ${selected.length} collection${selected.length === 1 ? "" : "s"}? Their products are hidden from the storefront too, until restored.`,
                  )
                ) {
                  return;
                }
                run(() => bulkUpdateCollections({ collectionIds: selected, action: "archive" }));
              }}
            >
              Archive
            </AdminButton>
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <AdminEmptyState
          title={query ? "No collections match that search" : "No collections yet"}
          description={
            query
              ? "Try a different title, or clear the search."
              : "Collections group your sets into the edits customers browse."
          }
          action={
            !query ? (
              <AdminButton variant="primary" onClick={() => setCreating(true)}>
                Add collection
              </AdminButton>
            ) : null
          }
        />
      ) : (
        <ul className="divide-y divide-border/60 rounded-lg border border-border/70 bg-surface [&>li:first-child]:rounded-t-lg [&>li:last-child]:rounded-b-lg">
          {visible.map((row) => {
            const status = primaryStatus(row);
            const isSelected = selected.includes(row.id);
            const imageUrl = publicImageUrl(row.coverPath) ?? collectionReferencePhoto(row.slug)?.url;

            return (
              <li
                key={row.id}
                className={cn(
                  "flex items-start gap-3 px-3 py-3 transition-colors sm:items-center sm:gap-4 sm:px-4",
                  isSelected ? "bg-accent-subtle/40" : "hover:bg-surface-subtle/50",
                )}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggle(row.id)}
                  aria-label={`Select ${row.title}`}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)] sm:mt-0"
                />

                {/* Same 4:5 frame in both states, so a row does not change shape
                    when a cover is uploaded. */}
                <Link
                  href={`/admin/collections/${row.id}`}
                  className="relative aspect-[4/5] w-11 shrink-0 overflow-hidden rounded-md border border-border/70 bg-surface-subtle sm:w-12"
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- external Storage URL; next/image needs remotePatterns config
                    <img
                      src={imageUrl}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover object-center"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-muted-foreground/50">
                      <ImageOff className="h-4 w-4" />
                    </span>
                  )}
                </Link>

                {/* Three-line card on a phone, the original identity stack from
                    `sm` up — see the product list for the same reasoning. */}
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-4">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <Link
                      href={`/admin/collections/${row.id}`}
                      className="min-w-0 truncate text-sm font-medium text-foreground transition-colors hover:text-accent"
                    >
                      {row.title}
                    </Link>

                    <span className="min-w-0 truncate text-[13px] text-muted-foreground">
                      {row.productCount} product{row.productCount === 1 ? "" : "s"}
                      {row.featured ? " · featured" : ""}
                    </span>

                    <span className="mt-1 sm:hidden">
                      <StatusPill tone={status.tone} title={status.title}>
                        {status.label}
                      </StatusPill>
                    </span>
                  </div>

                  <span className="hidden shrink-0 sm:block">
                    <StatusPill tone={status.tone} title={status.title}>
                      {status.label}
                    </StatusPill>
                  </span>
                </div>

                <Link href={`/admin/collections/${row.id}`} aria-label={`Edit ${row.title}`} className={cn(adminButtonClass("ghost", "sm"), "hidden sm:inline-flex")}>
                  <Pencil className="size-4" aria-hidden="true" /> Edit
                </Link>
                <RowActionsMenu label={`Actions for ${row.title}`}>
                  <Link
                    href={`/admin/collections/${row.id}`}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] text-foreground transition-colors hover:bg-surface-subtle"
                  >
                    Edit collection
                  </Link>
                  <Link
                    href={`/collections/${row.slug}?studio=1`}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] text-accent transition-colors hover:bg-accent-subtle"
                  >
                    Edit on storefront
                  </Link>

                  <div className="my-1 h-px bg-border/70" aria-hidden="true" />

                  {row.archived ? (
                    <MenuItem
                      disabled={pending}
                      onClick={() => run(() => restoreCollection({ collectionId: row.id }))}
                    >
                      Restore as draft
                    </MenuItem>
                  ) : (
                    <MenuItem
                      disabled={pending}
                      onClick={() => run(() => archiveCollection({ collectionId: row.id }))}
                    >
                      Archive
                    </MenuItem>
                  )}

                  <Link
                    href={`/admin/collections/${row.id}#danger`}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    Delete…
                  </Link>
                </RowActionsMenu>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
