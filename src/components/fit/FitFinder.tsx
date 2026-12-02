"use client";

import React, { useCallback, useRef, useState } from "react";

import { FINGERS, STANDARD_SIZES, createFitProfile, recommendSize, roundMm, type FitProfile } from "@/lib/fit-profile";
import { useFitProfile } from "@/lib/use-fit-profile";
import { cn } from "@/lib/utils";

import { CalibrateStep } from "./CalibrateStep";
import { clampPxPerMm, formatMm, guessPxPerMm, loadCalibration, prefersReducedMotion, saveCalibration } from "./calibration";
import { FitResult } from "./FitResult";
import { MeasureStep } from "./MeasureStep";
import { TapeStep } from "./TapeStep";

type View = "summary" | "calibrate" | "measure" | "tape" | "result";

const MEDIUM_WIDTHS = [...STANDARD_SIZES[2].widths];

/**
 * The Fit Finder: calibrate the screen with a card, measure five nails, get a
 * size. Everything happens on the device — no camera, nothing uploaded.
 */
export function FitFinder() {
  const { hydrated } = useFitProfile();

  return (
    <section aria-label="Fit Finder" className="card shadow-soft scroll-mt-28 p-4 sm:p-8 lg:p-10">
      {hydrated ? (
        <FitFinderTool />
      ) : (
        // Server and first paint: a calm placeholder of the same size, so the
        // saved profile (only readable in the browser) never flashes the wrong step.
        <div className="flex min-h-[32rem] flex-col gap-4" aria-busy="true">
          <span className="sr-only">Loading the Fit Finder</span>
          <div className="skeleton-in flex flex-col gap-4" aria-hidden="true">
            <div className="grid grid-cols-3 gap-3">
              {[0, 1, 2].map((step) => (
                <div key={step} className="skeleton h-1 rounded-full" />
              ))}
            </div>
            <div className="skeleton mt-4 h-3 w-24 rounded-full" />
            <div className="skeleton h-9 w-2/3 rounded-2xl" />
            <div className="skeleton h-4 w-full max-w-md rounded-full" />
            <div className="skeleton mt-4 h-56 w-full rounded-2xl" />
          </div>
        </div>
      )}
    </section>
  );
}

function sameWidths(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, index) => roundMm(value) === roundMm(b[index]));
}

function sizeAnnouncement(widths: number[]): string {
  const recommendation = recommendSize(widths);
  if (recommendation.size === "custom") return "Your size: custom fit recommended.";
  const size = STANDARD_SIZES.find((entry) => entry.id === recommendation.size);
  return `Your size: ${size?.name ?? recommendation.size}.`;
}

/** Mounted only in the browser, so state can start from storage directly. */
function FitFinderTool() {
  const { profile, save } = useFitProfile();
  const rootRef = useRef<HTMLDivElement>(null);

  const [chosenView, setChosenView] = useState<View | null>(null);
  const view: View = chosenView ?? (profile ? "summary" : "calibrate");
  const [interacted, setInteracted] = useState(false);
  const [message, setMessage] = useState("");

  const [remembered, setRemembered] = useState(() => loadCalibration() !== null);
  const [pxPerMm, setPxPerMm] = useState(() => loadCalibration() ?? guessPxPerMm());

  const [widths, setWidths] = useState<number[]>(() => (profile ? [...profile.widths] : [...MEDIUM_WIDTHS]));
  const [measured, setMeasured] = useState<boolean[]>(() => FINGERS.map(() => Boolean(profile)));
  const [fingerIndex, setFingerIndex] = useState(0);
  const [tapeValues, setTapeValues] = useState<string[]>(() =>
    profile?.method === "tape" ? profile.widths.map(formatMm) : FINGERS.map(() => ""),
  );

  const [result, setResult] = useState<{ widths: number[]; method: FitProfile["method"] } | null>(null);

  const announce = useCallback((text: string) => {
    // Clear first so repeating the same sentence is still read out.
    setMessage("");
    requestAnimationFrame(() => setMessage(text));
  }, []);

  const go = useCallback(
    (next: View, text?: string) => {
      setChosenView(next);
      setInteracted(true);
      if (text) announce(text);
      requestAnimationFrame(() => {
        const root = rootRef.current?.closest("section");
        if (root && root.getBoundingClientRect().top < 0) {
          root.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
        }
      });
    },
    [announce],
  );

  const changeFinger = (index: number) => {
    setMeasured((previous) => previous.map((value, i) => (i === fingerIndex ? true : value)));
    setFingerIndex(index);
    announce(`Finger ${index + 1} of ${FINGERS.length}, ${FINGERS[index]}. ${formatMm(widths[index])} millimetres.`);
  };

  const startMeasuring = () => {
    setFingerIndex(0);
    go("calibrate", "Step 1 of 3. Calibrate your screen.");
  };

  const showResult = (finalWidths: number[], method: FitProfile["method"]) => {
    setResult({ widths: finalWidths, method });
    go("result", `Step 3 of 3. ${sizeAnnouncement(finalWidths)}`);
  };

  let content: React.ReactNode;

  if (view === "summary" && profile) {
    content = (
      <FitResult
        mode="summary"
        widths={profile.widths}
        method={profile.method}
        savedAt={profile.savedAt}
        isSaved
        focusOnMount={interacted}
        onMeasureAgain={startMeasuring}
        onClear={() => {
          save(null);
          setWidths([...MEDIUM_WIDTHS]);
          setMeasured(FINGERS.map(() => false));
          setTapeValues(FINGERS.map(() => ""));
          setFingerIndex(0);
          go("calibrate", "Your saved size was cleared. Step 1 of 3. Calibrate your screen.");
        }}
      />
    );
  } else if (view === "measure") {
    content = (
      <MeasureStep
        pxPerMm={pxPerMm}
        widths={widths}
        fingerIndex={fingerIndex}
        measured={measured}
        focusOnMount={interacted}
        onWidthChange={(index, update) => {
          setWidths((previous) => previous.map((value, i) => (i === index ? update(value) : value)));
          setMeasured((previous) => previous.map((value, i) => (i === index ? true : value)));
        }}
        onFingerChange={changeFinger}
        onDone={() => {
          setMeasured(FINGERS.map(() => true));
          showResult([...widths], "screen");
        }}
        onRecalibrate={() => go("calibrate", "Step 1 of 3. Calibrate your screen.")}
        onUseTape={() => go("tape", "Type your measurements.")}
      />
    );
  } else if (view === "tape") {
    content = (
      <TapeStep
        values={tapeValues}
        focusOnMount={interacted}
        onValuesChange={setTapeValues}
        onDone={(typed) => showResult(typed, "tape")}
        onUseScreen={() => go("calibrate", "Step 1 of 3. Calibrate your screen.")}
      />
    );
  } else if (view === "result" && result) {
    const isSaved = Boolean(profile && profile.method === result.method && sameWidths(profile.widths, result.widths));
    content = (
      <FitResult
        mode="result"
        widths={result.widths}
        method={result.method}
        isSaved={isSaved}
        focusOnMount={interacted}
        onSave={() => {
          const next = createFitProfile(result.widths, result.method);
          save(next);
          announce(
            next.recommended === "custom"
              ? "Saved. Custom will be picked for you on every set."
              : `Saved. Size ${next.recommended.toUpperCase()} will be picked for you on every set.`,
          );
        }}
        onMeasureAgain={startMeasuring}
      />
    );
  } else {
    content = (
      <CalibrateStep
        pxPerMm={pxPerMm}
        onChange={(update) => setPxPerMm((previous) => clampPxPerMm(update(previous)))}
        remembered={remembered}
        focusOnMount={interacted}
        onConfirm={() => {
          saveCalibration(pxPerMm);
          setRemembered(true);
          go(
            "measure",
            `Step 2 of 3. Measure each nail. Finger ${fingerIndex + 1} of ${FINGERS.length}, ${FINGERS[fingerIndex]}.`,
          );
        }}
        onSkip={() => go("tape", "Type your measurements.")}
      />
    );
  }

  const stepNumber = view === "calibrate" ? 0 : view === "measure" || view === "tape" ? 1 : 2;

  return (
    <div ref={rootRef} className="flex flex-col gap-7">
      {view !== "summary" && <StepDots current={stepNumber} />}
      <div key={view} className="animate-rise">
        {content}
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {message}
      </p>
    </div>
  );
}

const STEP_NAMES = ["Your screen", "Your nails", "Your size"];

function StepDots({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Progress">
      {STEP_NAMES.map((name, index) => (
        <li key={name} className="flex flex-1 flex-col gap-1.5" aria-current={index === current ? "step" : undefined}>
          <span
            className={cn(
              "h-1 rounded-full transition-colors",
              index <= current ? "bg-accent" : "bg-surface-subtle",
            )}
          />
          <span className={cn("text-[11px]", index === current ? "font-medium text-foreground" : "text-muted-foreground")}>
            {name}
          </span>
        </li>
      ))}
    </ol>
  );
}
