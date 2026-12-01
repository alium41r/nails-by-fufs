import { Check } from "lucide-react";

import { ORDER_STEPS, orderStepIndex, type OrderStatus } from "@/lib/order-status";
import { cn } from "@/lib/utils";

/** The order's journey as five dots: done, current, still to come. */
export function OrderStepper({ status }: { status: OrderStatus }) {
  const current = orderStepIndex(status);
  if (current < 0) {
    return (
      <p className="rounded-xl bg-surface-subtle px-4 py-3 text-sm text-muted-foreground">
        This order was cancelled.
      </p>
    );
  }

  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Order progress">
      {ORDER_STEPS.map((step, index) => {
        const done = index < current || (index === current && status === "completed");
        const active = index === current && !done;
        return (
          <li key={step.status} className="flex min-w-0 flex-col items-center gap-1.5 text-center" aria-current={active ? "step" : undefined}>
            <span className="relative flex w-full items-center justify-center">
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={cn("absolute right-1/2 top-1/2 h-0.5 w-full -translate-y-1/2", index <= current ? "bg-accent" : "bg-border")}
                />
              )}
              <span
                className={cn(
                  "relative grid size-7 place-items-center rounded-full border-2 text-xs font-semibold",
                  done && "border-accent bg-accent text-accent-foreground",
                  active && "border-accent bg-surface text-accent ring-4 ring-accent/15",
                  !done && !active && "border-border bg-surface text-muted-foreground",
                )}
              >
                {done ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
              </span>
            </span>
            <span className={cn("text-[11px] leading-tight sm:text-xs", active ? "font-semibold text-foreground" : "text-muted-foreground")}>
              {step.label}
              <span className="sr-only">{done ? " (done)" : active ? " (now)" : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
