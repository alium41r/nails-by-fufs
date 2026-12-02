"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";

import {
  archiveCollection,
  archiveProduct,
  deleteCollection,
  deleteProduct,
  reassignCollectionProducts,
  restoreCollection,
  restoreProduct,
} from "@/app/admin/catalogue-lifecycle-actions";
import { AdminButton, Field, Select, TextInput } from "@/components/admin/ui/controls";
import { cn } from "@/lib/utils";

/**
 * Archive, bring back and delete — tucked into one collapsed box at the bottom
 * of the edit screens, so the destructive controls are there when wanted and out
 * of the way otherwise. Archiving is the safe default (fully reversible).
 * Deleting a set is one tap; deleting a collection asks for its exact name,
 * because it can take sets with it.
 */

type Outcome = { ok: boolean; message?: string; error?: string };

function useLifecycle() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; message: string } | null>(null);

  const run = (operation: () => Promise<Outcome>, after?: () => void) => {
    setNotice(null);
    startTransition(async () => {
      const result = await operation();
      if (result.ok) {
        setNotice({ kind: "ok", message: result.message ?? "Done." });
        if (after) after();
        else router.refresh();
      } else {
        setNotice({ kind: "error", message: result.error ?? "That didn’t work. Please try again." });
      }
    });
  };

  return { pending, notice, run, router };
}

function Notice({ notice }: { notice: { kind: "ok" | "error"; message: string } | null }) {
  return (
    <p
      aria-live="polite"
      className={cn(
        "text-sm",
        !notice && "sr-only",
        notice?.kind === "error" && "rounded-xl bg-danger-subtle p-3 text-danger",
        notice?.kind === "ok" && "rounded-xl bg-success-subtle p-3 text-success",
      )}
    >
      {notice?.message ?? ""}
    </p>
  );
}

function DangerBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details id="danger" className="group scroll-mt-24 rounded-2xl border border-border bg-surface">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
        {title}
        <span aria-hidden="true" className="transition-transform group-open:rotate-180">
          ⌄
        </span>
      </summary>
      <div className="flex flex-col gap-5 border-t border-border p-4">{children}</div>
    </details>
  );
}

function ConfirmDelete({
  what,
  name,
  consequence,
  pending,
  onDelete,
}: {
  what: string;
  name: string;
  consequence: string;
  pending: boolean;
  onDelete: (typed: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-11 self-start text-sm text-muted-foreground transition-colors hover:text-danger"
      >
        Delete for good…
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-danger-subtle/60 p-4">
      <div className="flex items-start gap-2.5 text-sm leading-relaxed text-danger">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          <span className="font-medium">This can’t be undone.</span> {consequence}
        </p>
      </div>
      <Field label={`Type “${name}” to confirm`} htmlFor={`confirm-delete-${what}`}>
        <TextInput
          id={`confirm-delete-${what}`}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="off"
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <AdminButton variant="danger" disabled={pending || typed.trim() !== name} onClick={() => onDelete(typed)}>
          {pending ? "Deleting…" : `Delete ${what}`}
        </AdminButton>
        <AdminButton
          variant="ghost"
          onClick={() => {
            setOpen(false);
            setTyped("");
          }}
        >
          Cancel
        </AdminButton>
      </div>
    </div>
  );
}

export function ProductLifecyclePanel({
  productId,
  archived,
}: {
  productId: string;
  /** Kept for callers. */
  productName?: string;
  /** Kept for callers; the address is no longer shown to the owner. */
  slug?: string;
  archived: boolean;
}) {
  const { pending, notice, run, router } = useLifecycle();

  return (
    <DangerBox title={archived ? "This set is archived — bring it back or delete it" : "Archive or delete this set"}>
      <Notice notice={notice} />
      {archived ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">
            It’s hidden from the shop. Bringing it back keeps it hidden until you switch on “Show in shop”.
          </p>
          <AdminButton className="self-start" disabled={pending} onClick={() => run(() => restoreProduct({ productId }))}>
            {pending ? "Working…" : "Bring it back"}
          </AdminButton>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">
            Archiving hides the set everywhere but keeps its photos and details, so you can bring it back any time.
          </p>
          <AdminButton
            variant="attention"
            className="self-start"
            disabled={pending}
            onClick={() => run(() => archiveProduct({ productId }))}
          >
            {pending ? "Working…" : "Archive this set"}
          </AdminButton>
        </div>
      )}
      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">
          Deleting removes the set and its photos for good. Past orders and sales keep their own copy of the name and price.
        </p>
        <AdminButton
          variant="danger"
          className="self-start"
          disabled={pending}
          onClick={() => run(() => deleteProduct({ productId }), () => router.push("/admin/catalogue"))}
        >
          {pending ? "Deleting…" : "Delete this set"}
        </AdminButton>
      </div>
    </DangerBox>
  );
}

export function CollectionLifecyclePanel({
  collectionId,
  collectionTitle,
  archived,
  productCount,
  otherCollections,
}: {
  collectionId: string;
  collectionTitle: string;
  /** Kept for callers; the address is no longer shown to the owner. */
  collectionSlug?: string;
  archived: boolean;
  productCount: number;
  otherCollections: { id: string; title: string }[];
}) {
  const { pending, notice, run, router } = useLifecycle();
  const [moveTo, setMoveTo] = useState("");

  return (
    <DangerBox
      title={archived ? "This collection is archived — bring it back or delete it" : "Archive or delete this collection"}
    >
      <Notice notice={notice} />
      {archived ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">
            It and its sets are hidden from the shop. Bringing it back keeps it hidden until you switch on “Show in shop”.
          </p>
          <AdminButton
            className="self-start"
            disabled={pending}
            onClick={() => run(() => restoreCollection({ collectionId }))}
          >
            {pending ? "Working…" : "Bring it back"}
          </AdminButton>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">
            Archiving hides this collection
            {productCount > 0 ? ` and the ${productCount} set${productCount === 1 ? "" : "s"} in it` : ""}. Nothing is
            deleted and you can bring it back.
          </p>
          <AdminButton
            variant="attention"
            className="self-start"
            disabled={pending}
            onClick={() => run(() => archiveCollection({ collectionId }))}
          >
            {pending ? "Working…" : "Archive this collection"}
          </AdminButton>
        </div>
      )}

      {productCount > 0 ? (
        <div className="flex flex-col gap-3 rounded-xl bg-surface-subtle/60 p-4">
          <p className="text-sm text-muted-foreground">
            To delete this collection, first move its {productCount} set{productCount === 1 ? "" : "s"} somewhere else.
            Deleting a collection never deletes sets.
          </p>
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Move the sets to" htmlFor="move-target" className="min-w-[12rem]">
              <Select id="move-target" value={moveTo} onChange={(event) => setMoveTo(event.target.value)}>
                <option value="">Choose…</option>
                {otherCollections.map((collection) => (
                  <option key={collection.id} value={collection.id}>
                    {collection.title}
                  </option>
                ))}
                <option value="none">No collection</option>
              </Select>
            </Field>
            <AdminButton
              disabled={pending || moveTo === ""}
              onClick={() =>
                run(() =>
                  reassignCollectionProducts({
                    fromCollectionId: collectionId,
                    toCollectionId: moveTo === "none" ? null : moveTo,
                  }),
                )
              }
            >
              {pending ? "Moving…" : "Move sets"}
            </AdminButton>
          </div>
        </div>
      ) : (
        <ConfirmDelete
          what="collection"
          name={collectionTitle}
          consequence="The collection and its cover photo are removed."
          pending={pending}
          onDelete={(typed) =>
            run(
              () => deleteCollection({ collectionId, confirmName: typed }),
              () => router.push("/admin/catalogue?tab=collections"),
            )
          }
        />
      )}
    </DangerBox>
  );
}
