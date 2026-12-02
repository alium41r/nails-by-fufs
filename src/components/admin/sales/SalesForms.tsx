"use client";

import { useActionState, useId, useRef, useState } from "react";
import { Pencil } from "lucide-react";

import type { QuickActionResult } from "@/components/admin/orders/action-result";
import { announce } from "@/components/admin/orders/toast";
import type { StudioAction } from "@/components/admin/orders/QuickAction";
import { AdminButton, TextInput } from "@/components/admin/ui/controls";
import { cn } from "@/lib/utils";

function useStudioAction(action: StudioAction, onDone?: () => void) {
  return useActionState(async (previous: QuickActionResult, data: FormData) => {
    const result = await action(previous, data);
    if (result?.ok) {
      announce(result.message);
      onDone?.();
    }
    return result;
  }, null);
}

function ErrorLine({ state }: { state: QuickActionResult }) {
  if (!state || state.ok) return null;
  return (
    <p role="alert" className="basis-full text-sm text-danger">
      {state.error}
    </p>
  );
}

/** A rupee amount field: "PKR" prefix, number keyboard on phones. */
export function RupeeInput({
  name = "price",
  defaultValue,
  label,
  autoFocus,
  className,
  required,
  id,
}: {
  name?: string;
  defaultValue?: string;
  label: string;
  autoFocus?: boolean;
  className?: string;
  required?: boolean;
  id?: string;
}) {
  return (
    <span className={cn("relative block", className)}>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
        PKR
      </span>
      <TextInput
        id={id}
        name={name}
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
        placeholder="4500"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        required={required}
        className="h-11 pl-11 tabular-nums sm:h-10"
      />
    </span>
  );
}

/**
 * The "sold for" price on a sale row. Shows the amount with an Edit button;
 * opens an inline field. `missing` rows open straight away with a clear prompt.
 */
export function SoldPriceEditor({
  action,
  kind,
  id,
  display,
  initial,
  missing,
  listed,
}: {
  action: StudioAction;
  kind: "shop" | "custom" | "booking";
  id: string;
  /** The formatted amount shown when not editing. */
  display: string;
  /** The rupee value to prefill. */
  initial: string;
  missing: boolean;
  /** Shop orders: the website price, for the "Use website price" reset. */
  listed: string | null;
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useStudioAction(action, () => setEditing(false));
  const inputId = useId();
  const form = useRef<HTMLFormElement>(null);

  if (!editing && !missing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="group inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[15px] font-semibold tabular-nums text-foreground hover:bg-surface-subtle"
        aria-label={`Sold for ${display}. Change the price`}
      >
        {display}
        <Pencil className="size-3.5 text-muted-foreground group-hover:text-accent" aria-hidden="true" />
      </button>
    );
  }

  return (
    <form ref={form} action={formAction} className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <label htmlFor={inputId} className="sr-only">Sold for</label>
      <RupeeInput id={inputId} label="Sold for" defaultValue={initial} autoFocus={editing} className="min-w-0 flex-1 sm:w-32 sm:flex-none" />
      <AdminButton type="submit" variant="accent" size="sm" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </AdminButton>
      {kind !== "shop" && missing && (
        <AdminButton
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => {
            const input = form.current?.elements.namedItem("price");
            if (input instanceof HTMLInputElement) input.value = "0";
            form.current?.requestSubmit();
          }}
        >
          No charge
        </AdminButton>
      )}
      {kind === "shop" && listed && (
        <AdminButton
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => {
            const input = form.current?.elements.namedItem("price");
            if (input instanceof HTMLInputElement) input.value = "";
            form.current?.requestSubmit();
          }}
        >
          Use website price
        </AdminButton>
      )}
      {editing && (
        <AdminButton type="button" variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={pending}>
          Cancel
        </AdminButton>
      )}
      <ErrorLine state={state} />
    </form>
  );
}

/** A form that runs one studio action, then clears itself on success. */
export function StudioForm({
  action,
  submitLabel,
  children,
  className,
  variant = "accent",
}: {
  action: StudioAction;
  submitLabel: string;
  children: React.ReactNode;
  className?: string;
  variant?: "accent" | "primary" | "secondary";
}) {
  const form = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useStudioAction(action, () => form.current?.reset());
  return (
    <form ref={form} action={formAction} className={cn("grid gap-3", className)}>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <AdminButton type="submit" variant={variant} disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </AdminButton>
        <ErrorLine state={state} />
      </div>
    </form>
  );
}
