import React from "react";
import { Check, X } from "lucide-react";
import type { TimelineStep } from "@/lib/tracking";
import { cn } from "@/lib/utils";

/**
 * The progress line on a tracking page.
 *
 * Vertical on phones (labels never squeeze), horizontal from `sm` up. Purely
 * presentational: the steps come from `orderTimeline` / `customTimeline` /
 * `bookingTimeline` in `@/lib/tracking`.
 */
export function TrackTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="grid grid-cols-1 sm:auto-cols-fr sm:grid-flow-col" aria-label="Progress">
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        const reached = step.state !== "upcoming";
        const nextReached = !last && steps[index + 1].state !== "upcoming";
        return (
          <li
            key={step.label}
            className="relative flex items-center gap-3 pb-6 last:pb-0 sm:flex-col sm:gap-2 sm:pb-0 sm:text-center"
            aria-current={step.state === "current" ? "step" : undefined}
          >
            {!last && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute left-[15px] top-8 bottom-0 w-0.5 rounded-full",
                  "sm:left-[calc(50%+20px)] sm:right-[calc(-50%+20px)] sm:top-[15px] sm:bottom-auto sm:h-0.5 sm:w-auto",
                  nextReached ? "bg-accent" : "bg-border",
                )}
              />
            )}
            <span
              aria-hidden="true"
              className={cn(
                "relative grid size-8 shrink-0 place-items-center rounded-full transition-colors",
                step.state === "done" && "bg-accent text-accent-foreground",
                step.state === "current" && step.tone === "default" && "border-2 border-accent bg-accent-subtle text-accent",
                step.state === "current" && step.tone === "success" && "border-2 border-success bg-success-subtle text-success",
                step.state === "current" && step.tone === "danger" && "border-2 border-danger bg-danger-subtle text-danger",
                step.state === "upcoming" && "border border-border bg-surface text-muted-foreground",
              )}
            >
              {step.state === "done" || (step.state === "current" && step.tone === "success") ? (
                <Check className="size-4" />
              ) : step.state === "current" && step.tone === "danger" ? (
                <X className="size-4" />
              ) : step.state === "current" ? (
                <span className="size-2.5 animate-pulse rounded-full bg-accent" />
              ) : (
                <span className="size-1.5 rounded-full bg-border" />
              )}
            </span>
            <span
              className={cn(
                "text-sm sm:text-xs sm:leading-snug",
                reached ? "font-medium text-foreground" : "text-muted-foreground",
                step.state === "current" && step.tone === "danger" && "text-danger",
              )}
            >
              {step.label}
              <span className="sr-only">
                {step.state === "done" ? " — done" : step.state === "current" ? " — current step" : " — not yet"}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
