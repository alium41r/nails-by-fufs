"use client";

import { useActionState } from "react";

import { adminButtonClass, type ButtonSize, type ButtonVariant } from "@/components/admin/ui/controls";
import { cn } from "@/lib/utils";
import type { QuickActionResult } from "./action-result";
import { announce } from "./toast";

export type StudioAction = (previous: QuickActionResult, data: FormData) => Promise<QuickActionResult>;

/**
 * One button that runs one server action — "Confirm", "Start making",
 * "Decline" — with the hidden fields it needs.
 *
 * Success is announced as a toast (the button often disappears with the item it
 * acted on); a failure stays next to the button so the owner sees why. A
 * `confirm` message asks before anything that is hard to undo. Without
 * JavaScript it is still an ordinary form post.
 */
export function QuickAction({
  action,
  fields,
  label,
  pendingLabel = "Saving…",
  variant = "secondary",
  size = "md",
  confirm,
  className,
  formClassName,
  icon,
}: {
  action: StudioAction;
  fields: Record<string, string | number>;
  label: string;
  pendingLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** When set, asks this question first. */
  confirm?: string;
  className?: string;
  formClassName?: string;
  icon?: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(async (previous: QuickActionResult, data: FormData) => {
    const result = await action(previous, data);
    if (result?.ok) announce(result.message);
    return result;
  }, null);

  return (
    <form
      action={formAction}
      className={cn("contents", formClassName)}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className={cn(adminButtonClass(variant, size), className)}
      >
        {icon}
        {pending ? pendingLabel : label}
      </button>
      {state && !state.ok && (
        <p role="alert" className="basis-full text-sm text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
