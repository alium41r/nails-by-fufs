"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, RotateCcw, X } from "lucide-react";

import { setAppointmentStatus } from "@/app/admin/booking-actions";
import { adminButtonClass } from "@/components/admin/ui/controls";
import { cn } from "@/lib/utils";

interface Choice {
  status: "confirmed" | "declined" | "pending_review";
  label: string;
  variant: "primary" | "secondary" | "danger";
  icon: React.ComponentType<{ className?: string }>;
  /** Asked before acting, for changes that affect a customer who is expecting to come. */
  confirm?: string;
}

function choicesFor(status: string, layout: "row" | "large"): Choice[] {
  if (status === "pending_review") {
    return [
      { status: "confirmed", label: "Confirm", variant: "primary", icon: Check },
      { status: "declined", label: "Decline", variant: "secondary", icon: X },
    ];
  }
  if (layout === "row") return [];
  if (status === "confirmed") {
    return [
      {
        status: "declined",
        label: "Cancel booking",
        variant: "danger",
        icon: X,
        confirm: "Cancel this confirmed booking? The time becomes free for others to book.",
      },
      { status: "pending_review", label: "Move back to requests", variant: "secondary", icon: RotateCcw },
    ];
  }
  if (status === "declined") {
    return [{ status: "pending_review", label: "Reopen request", variant: "secondary", icon: RotateCcw }];
  }
  return [];
}

/**
 * One-tap status buttons for a booking.
 *
 * `row` shows Confirm / Decline for requests only (the agenda); `large` shows
 * every sensible next step as big buttons (the detail screen). A success opens
 * the booking with the matching WhatsApp reply ready; a failure is announced
 * in place.
 */
export function BookingStatusButtons({
  id,
  status,
  layout = "row",
  confirmBlocked,
}: {
  id: string;
  status: string;
  layout?: "row" | "large";
  /** When set, Confirm is disabled and this explains why. */
  confirmBlocked?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const choices = choicesFor(status, layout);
  if (choices.length === 0 && !feedback) return null;

  const act = (choice: Choice) => {
    if (choice.confirm && !window.confirm(choice.confirm)) return;
    setBusy(choice.status);
    setFeedback(null);
    startTransition(async () => {
      const result = await setAppointmentStatus({ id, status: choice.status, expectedStatus: status });
      setBusy(null);
      if (result.ok) {
        // Land on the booking itself, where the matching WhatsApp reply is
        // already chosen — confirming is usually followed by telling them.
        router.replace(`/admin/appointments/${id}?saved=${encodeURIComponent(result.message)}`, {
          scroll: layout === "row",
        });
        return;
      }
      setFeedback({ ok: false, text: result.error });
      router.refresh();
    });
  };

  const large = layout === "large";

  return (
    <div className={cn("flex flex-col gap-2", large ? "w-full" : "items-start sm:items-end")}>
      <div className={cn("flex flex-wrap gap-2", large && "grid grid-cols-1 sm:flex")}>
        {choices.map((choice) => {
          const Icon = choice.icon;
          const blocked = choice.status === "confirmed" && Boolean(confirmBlocked);
          return (
            <button
              key={choice.status}
              type="button"
              onClick={() => act(choice)}
              disabled={pending || blocked}
              aria-busy={busy === choice.status}
              title={blocked ? confirmBlocked : undefined}
              className={cn(
                adminButtonClass(choice.variant, large ? "md" : "sm"),
                large && "min-h-12 px-5 text-[15px] sm:min-h-12",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {busy === choice.status ? "Saving…" : choice.label}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="text-[13px] leading-snug">
        {feedback && (
          <span className={feedback.ok ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}>
            {feedback.text}
          </span>
        )}
      </p>
    </div>
  );
}
