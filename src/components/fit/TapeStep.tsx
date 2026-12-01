"use client";

import React, { useState } from "react";
import { ArrowLeft, Check } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { tapeSteps } from "@/data/size-guide";
import { FINGERS, MAX_WIDTH_MM, MIN_WIDTH_MM, isPlausibleWidth } from "@/lib/fit-profile";

import { StepHeader } from "./StepHeader";

export interface TapeStepProps {
  values: string[];
  focusOnMount: boolean;
  onValuesChange: (values: string[]) => void;
  onDone: (widths: number[]) => void;
  onUseScreen: () => void;
}

export function parseWidthInput(value: string): number | null {
  const normalised = value.trim().replace(",", ".");
  if (!normalised) return null;
  const parsed = Number(normalised);
  return isPlausibleWidth(parsed) ? parsed : null;
}

export function TapeStep({ values, focusOnMount, onValuesChange, onDone, onUseScreen }: TapeStepProps) {
  const [showErrors, setShowErrors] = useState(false);
  const [touched, setTouched] = useState<boolean[]>(() => FINGERS.map(() => false));
  const parsed = values.map(parseWidthInput);

  const errorFor = (index: number) => {
    if (!showErrors && !touched[index]) return undefined;
    if (!values[index].trim()) return showErrors ? "Add this width" : undefined;
    return parsed[index] === null ? `Between ${MIN_WIDTH_MM} and ${MAX_WIDTH_MM} mm` : undefined;
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const firstBad = parsed.findIndex((value) => value === null);
    if (firstBad !== -1) {
      setShowErrors(true);
      document.getElementById(`fit-tape-${firstBad}`)?.focus();
      return;
    }
    onDone(parsed as number[]);
  };

  return (
    <form className="flex flex-col gap-6" onSubmit={submit} noValidate>
      <StepHeader eyebrow="Step 2 of 3" title="Type your measurements" focusOnMount={focusOnMount}>
        <p>Measure the hand you write with, in millimetres. Half millimetres are fine.</p>
      </StepHeader>

      <ol className="grid gap-2 sm:grid-cols-3">
        {tapeSteps.map((step, index) => (
          <li key={step.title} className="flex gap-3 rounded-2xl bg-surface-subtle/60 p-3.5 text-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-xs font-semibold text-accent">
              {index + 1}
            </span>
            <span>
              <span className="font-medium text-foreground">{step.title}. </span>
              <span className="text-muted-foreground">{step.instruction}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {FINGERS.map((finger, index) => (
          <Input
            key={finger}
            id={`fit-tape-${index}`}
            label={finger}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="e.g. 12.5"
            value={values[index]}
            error={errorFor(index)}
            rightIcon={<span className="text-xs">mm</span>}
            onBlur={() => setTouched((previous) => previous.map((value, i) => (i === index ? true : value)))}
            onChange={(event) => onValuesChange(values.map((value, i) => (i === index ? event.target.value : value)))}
          />
        ))}
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          size="lg"
          leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
          onClick={onUseScreen}
          className="w-full sm:w-auto"
        >
          Measure on screen
        </Button>
        <Button type="submit" size="lg" rightIcon={<Check className="h-4 w-4" aria-hidden="true" />} className="w-full sm:w-auto">
          See my size
        </Button>
      </div>
    </form>
  );
}
