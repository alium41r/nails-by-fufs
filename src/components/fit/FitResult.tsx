"use client";

import React from "react";
import { Check, RotateCcw, ShoppingBag, Sparkles, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { FINGERS, STANDARD_SIZES, recommendSize, type FitProfile } from "@/lib/fit-profile";
import { cn } from "@/lib/utils";

import { formatMm } from "./calibration";
import { StepHeader } from "./StepHeader";

export interface FitResultProps {
  mode: "result" | "summary";
  widths: number[];
  method: FitProfile["method"];
  savedAt?: string;
  isSaved: boolean;
  focusOnMount: boolean;
  onSave?: () => void;
  onMeasureAgain: () => void;
  onClear?: () => void;
}

type FingerFit = { label: string; tone: "good" | "note" | "off" };

/** How one nail sits against the size. `difference` = nail − press-on, in mm. */
function fingerFit(difference: number): FingerFit {
  if (difference > 1) return { label: "Too small", tone: "off" };
  if (difference < -2) return { label: "Too big", tone: "off" };
  if (difference < -0.5) return { label: "File a little", tone: "note" };
  return { label: "Great fit", tone: "good" };
}

const toneClasses: Record<FingerFit["tone"], string> = {
  good: "bg-success-subtle text-success",
  note: "bg-surface-subtle text-muted-foreground",
  off: "bg-warning-subtle text-warning",
};

function formatSavedDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function FitResult({
  mode,
  widths,
  method,
  savedAt,
  isSaved,
  focusOnMount,
  onSave,
  onMeasureAgain,
  onClear,
}: FitResultProps) {
  const recommendation = recommendSize(widths);
  const closest = STANDARD_SIZES.find((size) => size.id === recommendation.closest) ?? STANDARD_SIZES[2];
  const isCustom = recommendation.size === "custom";
  const savedDate = savedAt ? formatSavedDate(savedAt) : "";

  return (
    <div className="flex flex-col gap-7">
      <StepHeader
        eyebrow={mode === "summary" ? "Your saved size" : "Step 3 of 3"}
        title={isCustom ? "Custom fit recommended" : `You’re a ${closest.name}`}
        focusOnMount={focusOnMount}
      >
        <p>{recommendation.summary}</p>
      </StepHeader>

      {/* The answer, big. */}
      <div className="flex items-center gap-5 rounded-2xl border border-accent/30 bg-accent-subtle/50 p-5 sm:p-6 animate-rise">
        <span
          className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-soft font-display text-3xl font-light"
          aria-hidden="true"
        >
          {isCustom ? <Sparkles className="h-8 w-8" /> : closest.label}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="eyebrow text-accent">{isCustom ? "Made to your widths" : `Size ${closest.label}`}</span>
          <p className="text-sm leading-relaxed text-foreground">
            {isCustom
              ? "Choose Custom on any set, or ask for a custom-fit set — Fufs will shape each nail to your measurements."
              : "Choose this size on any set and it will fit all five nails."}
          </p>
          {mode === "summary" && savedDate && (
            <p className="text-xs text-muted-foreground">
              Saved on this device · {savedDate} · {method === "screen" ? "measured on screen" : "typed in"}
            </p>
          )}
        </div>
      </div>

      {/* Per-finger comparison against the closest size. */}
      <div className="overflow-hidden rounded-2xl border border-border">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Your nail widths compared with size {closest.label}, in millimetres</caption>
          <thead className="bg-surface-subtle/60 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2.5 font-medium sm:px-4">Finger</th>
              <th scope="col" className="px-2 py-2.5 text-right font-medium">You</th>
              <th scope="col" className="px-2 py-2.5 text-right font-medium">{closest.label}</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium sm:px-4">
                <span className="sr-only">Fit</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {FINGERS.map((finger, index) => {
              const fit = fingerFit(recommendation.differences[index]);
              return (
                <tr key={finger}>
                  <th scope="row" className="px-3 py-3 font-medium text-foreground sm:px-4 max-[359px]:px-2">{finger}</th>
                  <td className="px-2 py-3 text-right font-mono text-foreground">{formatMm(widths[index])}</td>
                  <td className="px-2 py-3 text-right font-mono text-muted-foreground">{closest.widths[index]}</td>
                  <td className="px-3 py-3 text-right sm:px-4">
                    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium leading-tight text-center", toneClasses[fit.tone])}>
                      {fit.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3">
        {mode === "result" && (
          isSaved ? (
            <p className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-success">
              <Check className="h-4 w-4" aria-hidden="true" />
              Saved. We’ll pick {isCustom ? "Custom" : `size ${closest.label}`} for you on every set.
            </p>
          ) : (
            <Button type="button" size="lg" variant="accent" onClick={onSave} leftIcon={<Check className="h-4 w-4" aria-hidden="true" />} fullWidth className="sm:w-auto sm:self-start">
              Save my size
            </Button>
          )
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          {isCustom && (
            <Button href="/custom" size="lg" variant={isSaved || mode === "summary" ? "primary" : "outline"} leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />} className="w-full sm:w-auto">
              Request a custom-fit set
            </Button>
          )}
          <Button
            href="/shop"
            size="lg"
            variant={!isCustom && (isSaved || mode === "summary") ? "primary" : "outline"}
            leftIcon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            Shop sets in my size
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 pt-1 text-sm sm:justify-start">
          <button type="button" onClick={onMeasureAgain} className="inline-flex min-h-11 items-center gap-1.5 text-accent underline-offset-4 hover:underline cursor-pointer">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Measure again
          </button>
          {onClear && (
            <button type="button" onClick={onClear} className="inline-flex min-h-11 items-center gap-1.5 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline cursor-pointer">
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear my size
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
