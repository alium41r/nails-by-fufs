"use client";

import { useActionState, useId, useState } from "react";
import { Truck } from "lucide-react";

import { moveOrderAction, updateShippingAction } from "@/app/admin/order-actions";
import { AdminButton, TextInput, adminButtonClass } from "@/components/admin/ui/controls";
import { COURIERS, COURIER_NAME_MAX, TRACKING_NUMBER_MAX } from "@/lib/admin/message-templates";
import { cn } from "@/lib/utils";
import type { QuickActionResult } from "./action-result";
import { announce } from "./toast";

/**
 * "Mark as shipped": asks which courier and the tracking number, then moves the
 * order on in the same tap. With `mode="update"` it corrects the details of an
 * order that has already left.
 */
export function ShipForm({
  orderId,
  version,
  mode = "ship",
  defaultCourier,
  defaultTracking,
  startOpen = false,
}: {
  orderId: string;
  version: number;
  mode?: "ship" | "update";
  defaultCourier?: string | null;
  defaultTracking?: string | null;
  startOpen?: boolean;
}) {
  const known = defaultCourier && (COURIERS as readonly string[]).includes(defaultCourier) ? defaultCourier : null;
  const [open, setOpen] = useState(startOpen);
  const [courier, setCourier] = useState<string>(known ?? (defaultCourier ? "Other" : ""));
  const id = useId();
  const action = mode === "ship" ? moveOrderAction : updateShippingAction;
  const [state, formAction, pending] = useActionState(async (previous: QuickActionResult, data: FormData) => {
    const result = await action(previous, data);
    if (result?.ok) {
      announce(result.message);
      if (mode === "update") setOpen(false);
    }
    return result;
  }, null);

  if (!open) {
    return mode === "ship" ? (
      <button type="button" onClick={() => setOpen(true)} className={cn(adminButtonClass("accent", "lg"), "w-full sm:w-auto")}>
        <Truck className="size-5" aria-hidden="true" />
        Mark as shipped
      </button>
    ) : (
      <button type="button" onClick={() => setOpen(true)} className="w-fit text-sm font-medium text-accent hover:underline">
        Change courier or tracking number
      </button>
    );
  }

  return (
    <form action={formAction} className="grid gap-4 rounded-xl border border-border bg-surface-subtle/50 p-4">
      <input type="hidden" name="id" value={orderId} />
      <input type="hidden" name="version" value={version} />
      {mode === "ship" && <input type="hidden" name="to" value="shipped" />}

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-semibold text-foreground">Which courier?</legend>
        <div className="flex flex-wrap gap-2">
          {[...COURIERS, "Other"].map((name) => (
            <label
              key={name}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
                courier === name ? "border-accent bg-accent-subtle text-accent" : "border-border bg-surface text-foreground hover:border-accent/50",
              )}
            >
              <input
                type="radio"
                name="courier"
                value={name}
                checked={courier === name}
                onChange={() => setCourier(name)}
                className="sr-only"
                required
              />
              {name}
            </label>
          ))}
        </div>
      </fieldset>

      {courier === "Other" && (
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-other`} className="text-sm font-medium">Courier name</label>
          <TextInput
            id={`${id}-other`}
            name="courier_other"
            required
            maxLength={COURIER_NAME_MAX}
            defaultValue={known ? "" : defaultCourier ?? ""}
            className="h-11"
          />
        </div>
      )}

      <div className="grid gap-1.5">
        <label htmlFor={`${id}-tracking`} className="text-sm font-medium">
          Tracking number <span className="text-[11px] font-normal text-muted-foreground">optional</span>
        </label>
        <TextInput
          id={`${id}-tracking`}
          name="tracking_number"
          inputMode="text"
          autoComplete="off"
          maxLength={TRACKING_NUMBER_MAX}
          defaultValue={defaultTracking ?? ""}
          className="h-11"
        />
        <p className="text-xs text-muted-foreground">The customer sees this on their tracking page.</p>
      </div>

      {state && !state.ok && <p role="alert" className="text-sm text-danger">{state.error}</p>}

      <div className="flex flex-wrap gap-2">
        <AdminButton type="submit" variant="accent" size="lg" disabled={pending} aria-busy={pending} className="flex-1 sm:flex-none">
          {pending ? "Saving…" : mode === "ship" ? "Mark as shipped" : "Save delivery details"}
        </AdminButton>
        <AdminButton type="button" variant="ghost" size="lg" onClick={() => setOpen(false)} disabled={pending}>
          Not yet
        </AdminButton>
      </div>
    </form>
  );
}
