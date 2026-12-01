"use client";

import React from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { FINGERS } from "@/lib/fit-profile";
import { cn } from "@/lib/utils";

import { Adjuster } from "./Adjuster";
import { MEASURE_MAX_MM, MEASURE_MIN_MM, MEASURE_STEP_MM, formatMm } from "./calibration";
import { NailGuide } from "./NailGuide";
import { StepHeader } from "./StepHeader";

export interface MeasureStepProps {
  pxPerMm: number;
  widths: number[];
  fingerIndex: number;
  measured: boolean[];
  focusOnMount: boolean;
  onWidthChange: (index: number, update: (previous: number) => number) => void;
  onFingerChange: (index: number) => void;
  onDone: () => void;
  onRecalibrate: () => void;
  onUseTape: () => void;
}

export function MeasureStep({
  pxPerMm,
  widths,
  fingerIndex,
  measured,
  focusOnMount,
  onWidthChange,
  onFingerChange,
  onDone,
  onRecalibrate,
  onUseTape,
}: MeasureStepProps) {
  const finger = FINGERS[fingerIndex];
  const width = widths[fingerIndex];
  const isLast = fingerIndex === FINGERS.length - 1;

  return (
    <div className="flex flex-col gap-6">
      <StepHeader eyebrow="Step 2 of 3" title="Measure each nail" focusOnMount={focusOnMount}>
        <p>
          Use the hand you write with. Lay your fingertip flat on the screen between the two lines, then adjust until
          the lines just touch the sides of your nail at its widest point.
        </p>
      </StepHeader>

      {/* Finger progress: tap any finger to go back to it. */}
      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium text-foreground">
          Finger {fingerIndex + 1} of {FINGERS.length} <span className="text-muted-foreground">· {finger}</span>
        </p>
        <ol className="grid grid-cols-5 gap-1.5" aria-label="Fingers">
          {FINGERS.map((name, index) => {
            const current = index === fingerIndex;
            const done = measured[index] && !current;
            return (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => onFingerChange(index)}
                  aria-current={current ? "step" : undefined}
                  aria-label={`${name}${measured[index] ? `, ${formatMm(widths[index])} millimetres` : ""}`}
                  className={cn(
                    "flex min-h-11 w-full flex-col items-center justify-center rounded-xl border px-1 py-1.5 text-[11px] leading-tight transition-colors cursor-pointer",
                    current
                      ? "border-accent bg-accent-subtle text-accent font-semibold"
                      : done
                        ? "border-border bg-surface text-foreground"
                        : "border-border-subtle bg-surface-subtle/50 text-muted-foreground hover:border-accent/50",
                  )}
                >
                  <span>{name}</span>
                  <span className="font-mono text-[10px] opacity-80">
                    {measured[index] ? formatMm(widths[index]) : "—"}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex flex-col items-center gap-2 overflow-hidden rounded-2xl border border-border-subtle bg-surface-subtle/40 py-6">
        <NailGuide widthMm={width} pxPerMm={pxPerMm} />
        <p className="mt-2 font-display text-5xl font-light tracking-tight text-foreground" aria-hidden="true">
          {formatMm(width)}
          <span className="ml-1 font-sans text-base text-muted-foreground">mm</span>
        </p>
      </div>

      <Adjuster
        id="fit-nail-width"
        label={`${finger} nail width`}
        value={width}
        min={MEASURE_MIN_MM}
        max={MEASURE_MAX_MM}
        step={MEASURE_STEP_MM}
        buttonStep={MEASURE_STEP_MM}
        valueText={`${formatMm(width)} millimetres`}
        decreaseLabel={`Narrower, ${finger.toLowerCase()} nail`}
        increaseLabel={`Wider, ${finger.toLowerCase()} nail`}
        onChange={(update) => onWidthChange(fingerIndex, update)}
      />

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          size="lg"
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          onClick={() => (fingerIndex === 0 ? onRecalibrate() : onFingerChange(fingerIndex - 1))}
          className="w-full sm:w-auto"
        >
          {fingerIndex === 0 ? "Back" : FINGERS[fingerIndex - 1]}
        </Button>
        <Button
          type="button"
          size="lg"
          rightIcon={isLast ? <Check className="h-4 w-4" aria-hidden="true" /> : <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          onClick={() => (isLast ? onDone() : onFingerChange(fingerIndex + 1))}
          className="w-full sm:w-auto"
        >
          {isLast ? "See my size" : `Next: ${FINGERS[fingerIndex + 1]}`}
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-border-subtle pt-4 text-sm">
        <button type="button" onClick={onUseTape} className="min-h-11 text-accent underline-offset-4 hover:underline cursor-pointer">
          Type measurements instead
        </button>
        <button type="button" onClick={onRecalibrate} className="min-h-11 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline cursor-pointer">
          Re-check my screen
        </button>
      </div>
    </div>
  );
}
