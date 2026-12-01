"use client";

import React, { useEffect, useRef, useState } from "react";
import { CreditCard } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { CARD_HEIGHT_MM, CARD_WIDTH_MM } from "@/lib/fit-profile";
import { cn } from "@/lib/utils";

import { Adjuster } from "./Adjuster";
import { MAX_PX_PER_MM, MIN_PX_PER_MM, PX_PER_MM_STEP } from "./calibration";
import { StepHeader } from "./StepHeader";

/** ISO ID-1 corner radius. */
const CARD_CORNER_MM = 3.18;
/** Below this width the card is drawn upright so its long edge fits a phone. */
const LANDSCAPE_MIN_WIDTH = 560;

export interface CalibrateStepProps {
  pxPerMm: number;
  onChange: (update: (previous: number) => number) => void;
  remembered: boolean;
  focusOnMount: boolean;
  onConfirm: () => void;
  onSkip: () => void;
}

export function CalibrateStep({ pxPerMm, onChange, remembered, focusOnMount, onConfirm, onSkip }: CalibrateStepProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const [areaWidth, setAreaWidth] = useState<number | null>(null);

  useEffect(() => {
    const element = areaRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setAreaWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const longPx = CARD_WIDTH_MM * pxPerMm;
  const shortPx = CARD_HEIGHT_MM * pxPerMm;
  // Upright on narrow screens: the long edge — the one being matched — then runs
  // down the page and is never cut off. The short edge may run past the side.
  const landscape = areaWidth !== null && areaWidth >= LANDSCAPE_MIN_WIDTH && longPx <= areaWidth;
  const cardWidth = landscape ? longPx : shortPx;
  const cardHeight = landscape ? shortPx : longPx;
  const radius = CARD_CORNER_MM * pxPerMm;

  return (
    <div className="flex flex-col gap-6">
      <StepHeader eyebrow="Step 1 of 3" title="Calibrate your screen" focusOnMount={focusOnMount}>
        <p>
          Every screen is a different size, so we match it to something you already have: any bank card, debit card or
          your CNIC.
        </p>
      </StepHeader>

      <ol className="grid gap-2 text-sm text-foreground sm:grid-cols-2">
        <li className="flex gap-3 rounded-2xl bg-surface-subtle/60 p-3.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-xs font-semibold text-accent">1</span>
          <span>Hold the card flat on the screen with its corner in the outline’s top-left corner.</span>
        </li>
        <li className="flex gap-3 rounded-2xl bg-surface-subtle/60 p-3.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-xs font-semibold text-accent">2</span>
          <span>
            Slide until the <strong className="font-semibold text-accent">rose edge</strong> lines up with the end of your
            card.
          </span>
        </li>
      </ol>

      {remembered && (
        <p className="text-sm text-muted-foreground" role="note">
          We remembered your screen from last time. Give it a quick check, then carry on.
        </p>
      )}

      {/* The card. Anchored top-left; overflow is clipped rather than scrolled. */}
      <div
        ref={areaRef}
        className="relative -mx-1 overflow-hidden rounded-2xl"
        style={{ height: cardHeight + 8 }}
        aria-hidden="true"
      >
        <div
          className="absolute left-1 top-1 border-2 border-dashed border-foreground/35 bg-accent-subtle/40 transition-[width,height] duration-75"
          style={{ width: cardWidth, height: cardHeight, borderRadius: radius }}
        >
          {/* The edge being matched: right side in landscape, bottom when upright. */}
          <span
            className={cn(
              "absolute bg-accent",
              landscape ? "-right-[3px] top-[-2px] bottom-[-2px] w-1 rounded-full" : "-bottom-[3px] left-[-2px] right-[-2px] h-1 rounded-full",
            )}
          />
          <span className="absolute left-0 top-0 h-5 w-5 rounded-tl-[inherit] border-l-4 border-t-4 border-accent" />
          {/* A faint chip so the outline reads as a card. */}
          <span
            className="absolute rounded-md border border-foreground/15 bg-foreground/5"
            style={{
              width: 11 * pxPerMm,
              height: 8.5 * pxPerMm,
              left: landscape ? 9 * pxPerMm : 22 * pxPerMm,
              top: landscape ? 19 * pxPerMm : 9 * pxPerMm,
            }}
          />
          <span className="absolute inset-0 flex items-center justify-center text-muted-foreground/70">
            <CreditCard className="h-8 w-8" />
          </span>
        </div>
      </div>

      <Adjuster
        id="fit-calibration"
        label="Card outline size"
        value={pxPerMm}
        min={MIN_PX_PER_MM}
        max={MAX_PX_PER_MM}
        step={PX_PER_MM_STEP}
        buttonStep={0.02}
        valueText={`Card outline ${Math.round(longPx)} pixels long`}
        decreaseLabel="Make the card outline smaller"
        increaseLabel="Make the card outline bigger"
        onChange={onChange}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="button" size="lg" onClick={onConfirm} className="w-full sm:w-auto">
          It matches — next
        </Button>
        <Button type="button" variant="ghost" size="md" onClick={onSkip} className="w-full sm:w-auto normal-case tracking-normal text-sm">
          Skip — I’ll type my measurements
        </Button>
      </div>
    </div>
  );
}
