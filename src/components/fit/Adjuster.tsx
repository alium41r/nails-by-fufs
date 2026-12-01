"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

export interface AdjusterProps {
  id: string;
  label: string;
  /** Hide the visible label (it stays available to screen readers). */
  hideLabel?: boolean;
  value: number;
  min: number;
  max: number;
  /** Slider granularity. */
  step: number;
  /** How far one press of − / + moves the value. */
  buttonStep: number;
  /** What a screen reader hears for the current value, e.g. "12.5 millimetres". */
  valueText: string;
  decreaseLabel: string;
  increaseLabel: string;
  /** Receives an updater so press-and-hold always steps from the latest value. */
  onChange: (update: (previous: number) => number) => void;
  className?: string;
}

/**
 * A big, thumb-friendly − [slider] + control.
 *
 * The slider is a real `<input type="range">`, so arrow keys, Page Up/Down,
 * Home/End and screen readers all work. Holding − or + repeats the step, which
 * matters on the calibration slider where the customer may need many nudges.
 */
export function Adjuster({
  id,
  label,
  hideLabel = false,
  value,
  min,
  max,
  step,
  buttonStep,
  valueText,
  decreaseLabel,
  increaseLabel,
  onChange,
  className,
}: AdjusterProps) {
  const clampTo = useCallback(
    (next: number) => {
      const decimals = Math.max(0, -Math.floor(Math.log10(step)));
      return Number(Math.min(max, Math.max(min, next)).toFixed(decimals));
    },
    [min, max, step],
  );

  const nudge = useCallback(
    (direction: 1 | -1) => onChange((previous) => clampTo(previous + direction * buttonStep)),
    [onChange, clampTo, buttonStep],
  );

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className={cn("text-sm font-medium text-foreground", hideLabel && "sr-only")}>
        {label}
      </label>
      <div className="flex items-center gap-3">
        <HoldButton label={decreaseLabel} disabled={value <= min} onStep={() => nudge(-1)}>
          <Minus className="h-5 w-5" aria-hidden="true" />
        </HoldButton>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={valueText}
          onChange={(event) => {
            const next = clampTo(Number(event.target.value));
            onChange(() => next);
          }}
          className="h-12 min-w-0 flex-1 cursor-pointer accent-accent touch-pan-y"
        />
        <HoldButton label={increaseLabel} disabled={value >= max} onStep={() => nudge(1)}>
          <Plus className="h-5 w-5" aria-hidden="true" />
        </HoldButton>
      </div>
    </div>
  );
}

interface HoldButtonProps {
  label: string;
  disabled: boolean;
  onStep: () => void;
  children: React.ReactNode;
}

const HOLD_DELAY_MS = 400;
const HOLD_INTERVAL_MS = 70;

function HoldButton({ label, disabled, onStep, children }: HoldButtonProps) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeated = useRef(false);
  const stepRef = useRef(onStep);

  useEffect(() => {
    stepRef.current = onStep;
  }, [onStep]);

  const stop = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => stop, [stop]);

  useEffect(() => {
    if (disabled) stop();
  }, [disabled, stop]);

  const start = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    repeated.current = false;
    stop();
    const tick = () => {
      repeated.current = true;
      stepRef.current();
      timer.current = setTimeout(tick, HOLD_INTERVAL_MS);
    };
    timer.current = setTimeout(tick, HOLD_DELAY_MS);
  };

  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
      onClick={() => {
        // A hold already stepped; the click that ends it should not add one more.
        if (repeated.current) {
          repeated.current = false;
          return;
        }
        onStep();
      }}
      className="inline-flex h-12 w-12 shrink-0 select-none items-center justify-center rounded-full border border-border bg-surface text-foreground shadow-soft transition-colors hover:border-accent/60 hover:text-accent active:scale-95 disabled:pointer-events-none disabled:opacity-40 cursor-pointer touch-manipulation"
    >
      {children}
    </button>
  );
}
