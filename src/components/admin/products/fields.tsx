"use client";

import React, { useId } from "react";

import { cn } from "@/lib/utils";
import { cleanRupees } from "./set-options";

/**
 * Small, friendly controls shared by the "Add a set" and "Edit a set" screens.
 * Big touch targets, plain labels, one job each.
 */

/** A row of pill choices that behaves like a radio group. */
export function ChoiceChips({
  label,
  options,
  value,
  onChange,
  hint,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (next: string) => void;
  hint?: string;
}) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-sm font-medium text-foreground">
        {label}
      </span>
      {hint && <p className="-mt-1 text-sm text-muted-foreground">{hint}</p>}
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.toLowerCase() === value.toLowerCase();
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option)}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                selected
                  ? "border-accent bg-accent-subtle font-medium text-accent"
                  : "border-border bg-surface text-foreground hover:border-accent/50",
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Tap-to-fill suggestions shown under a free-text field. */
export function Suggestions({
  options,
  onPick,
  label,
}: {
  options: readonly string[];
  onPick: (value: string) => void;
  label: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" aria-label={label} role="group">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onPick(option)}
          className="inline-flex min-h-8 items-center rounded-full bg-surface-subtle px-3 text-xs text-muted-foreground transition-colors hover:bg-accent-subtle hover:text-accent"
        >
          {option}
        </button>
      ))}
    </div>
  );
}

/** An on/off switch with a label and one line of explanation. */
export function ToggleRow({
  label,
  description,
  checked,
  onChange,
  id,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  id?: string;
}) {
  const generated = useId();
  const switchId = id ?? generated;
  const descriptionId = `${switchId}-description`;
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <label htmlFor={switchId} className="cursor-pointer text-sm font-medium text-foreground">
          {label}
        </label>
        {description && (
          <p id={descriptionId} className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? descriptionId : undefined}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          checked ? "bg-accent" : "bg-border",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "size-6 rounded-full bg-white shadow-sm transition-transform",
            checked ? "translate-x-5" : "translate-x-0",
          )}
        />
      </button>
    </div>
  );
}

/** Rupee amount with a fixed "Rs" prefix. PKR is the only currency. */
export function RupeeInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="relative max-w-xs">
      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground">
        Rs
      </span>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(cleanRupees(event.target.value))}
        placeholder="4500"
        className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-base text-foreground tabular-nums placeholder:text-muted-foreground/60 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20 focus-visible:outline-none sm:text-sm"
      />
    </div>
  );
}

/** A labelled field with optional hint, for the set screens. */
export function SetField({
  label,
  htmlFor,
  hint,
  optional,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="flex flex-wrap items-baseline gap-2 text-sm font-medium text-foreground">
        {label}
        {optional && <span className="text-xs font-normal text-muted-foreground">optional</span>}
      </label>
      {hint && <p className="-mt-1 text-sm leading-relaxed text-muted-foreground">{hint}</p>}
      {children}
    </div>
  );
}

export const setInputClass =
  "w-full rounded-xl border border-border bg-surface px-3.5 text-base text-foreground placeholder:text-muted-foreground/60 " +
  "transition-colors focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20 focus-visible:outline-none sm:text-sm";
