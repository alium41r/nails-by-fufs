"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useStudio } from "@/lib/studio/hooks";
import { trackStudioOverlay } from "@/lib/studio/overlay";
import { useSaveStatus } from "@/lib/studio/save-status";
import { AlertCircle, Check, CheckCircle2, Eye, LayoutDashboard, Loader2, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

export function StudioToolbar() {
  const {
    isActive,
    isPreviewMode,
    pendingCount,
    setPreviewMode,
    setActive,
    resetAllDrafts,
  } = useStudio();

  const save = useSaveStatus();
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  // While the confirmation is open it owns Escape, and focus moves into it.
  useEffect(() => {
    if (!showExitConfirm) return;
    const releaseOverlay = trackStudioOverlay();
    cancelButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setShowExitConfirm(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      releaseOverlay();
    };
  }, [showExitConfirm]);

  if (!isActive) {
    return null;
  }

  const handleExitClick = () => {
    if (pendingCount > 0) {
      setShowExitConfirm(true);
    } else {
      setActive(false);
    }
  };

  const handleConfirmExit = (discard: boolean) => {
    if (discard) {
      resetAllDrafts();
      // Clearing the drafts unmounts this toolbar, so nothing else may follow.
      setActive(false);
      return;
    }
    setShowExitConfirm(false);
    setActive(false);
  };

  return (
    <>
      <header
        role="region"
        aria-label="Edit shop toolbar"
        className={cn(
          "fixed top-0 right-0 left-0 z-50 h-11 px-2 sm:px-4",
          "border-b border-white/10 bg-stone-950/90 text-stone-100 shadow-md backdrop-blur-md",
          "flex items-center justify-between gap-2 text-[13px] select-none",
        )}
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <span className="inline-flex min-w-0 items-center gap-2 rounded-full bg-white/10 px-3 py-1">
            <span
              aria-hidden="true"
              className={cn("size-2 shrink-0 rounded-full", isPreviewMode ? "bg-amber-400" : "bg-emerald-400")}
            />
            <span aria-hidden="true" className="truncate font-medium">
              {isPreviewMode ? "Previewing" : "Editing your shop"}
            </span>
          </span>

          <span role="status" aria-live="polite" className="flex min-w-0 items-center">
            {save.state === "saving" && (
              <span className="inline-flex items-center gap-1.5 text-xs text-stone-300">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Saving…
              </span>
            )}
            {save.state === "saved" && (
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
                <Check className="size-3.5" aria-hidden="true" />
                {save.message}
              </span>
            )}
            {save.state === "error" && (
              <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-rose-500/20 px-2.5 py-1 text-xs text-rose-100">
                <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{save.message}</span>
              </span>
            )}
            {save.state === "idle" && !isPreviewMode && (
              <span className="hidden text-xs text-stone-400 lg:inline">
                Click any words to type over them. Photos have a Change photo button.
              </span>
            )}
          </span>

          {pendingCount > 0 && (
            <span
              title="Changes you haven’t saved yet. Customers can’t see them."
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-1 text-xs text-amber-200"
            >
              <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
              {pendingCount}
              <span className="hidden sm:inline"> unsaved</span>
              <span className="sr-only sm:hidden"> unsaved changes</span>
            </span>
          )}
        </div>

        {/* Icon-only below `sm`; every control keeps an accessible name. */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => setPreviewMode(!isPreviewMode)}
            aria-label={isPreviewMode ? "Back to editing" : "Preview as a customer"}
            aria-pressed={isPreviewMode}
            title={isPreviewMode ? "Back to editing" : "See the page the way customers do"}
            className={cn(
              "touch-target inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 transition-colors",
              isPreviewMode
                ? "bg-amber-400 font-medium text-stone-950 hover:bg-amber-300"
                : "text-stone-200 hover:bg-white/10 hover:text-white",
            )}
          >
            <Eye className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">{isPreviewMode ? "Back to editing" : "Preview"}</span>
          </button>

          <Link
            href="/admin"
            aria-label="Open dashboard"
            title="Open dashboard"
            className="touch-target inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-stone-200 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LayoutDashboard className="size-4" aria-hidden="true" />
            <span className="hidden md:inline">Open dashboard</span>
          </Link>

          <button
            type="button"
            onClick={handleExitClick}
            aria-label="Stop editing"
            title="Stop editing"
            className="touch-target inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-medium text-stone-950 transition-colors hover:bg-stone-200"
          >
            <LogOut className="size-4 sm:hidden" aria-hidden="true" />
            <span className="hidden sm:inline">Done</span>
          </button>
        </div>
      </header>

      {showExitConfirm && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-stone-950/60 p-4 backdrop-blur-xs animate-fade sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="studio-exit-confirm-title"
            aria-describedby="studio-exit-confirm-body"
            className="flex w-full max-w-sm flex-col gap-4 rounded-3xl border border-border bg-surface p-5 text-foreground shadow-lift animate-rise"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <h3 id="studio-exit-confirm-title" className="font-display text-xl font-light text-foreground">
                  You have unsaved changes
                </h3>
                <p id="studio-exit-confirm-body" className="text-sm leading-relaxed text-muted-foreground">
                  {pendingCount} {pendingCount === 1 ? "change hasn’t" : "changes haven’t"} been saved, so customers
                  can’t see {pendingCount === 1 ? "it" : "them"}. Keep {pendingCount === 1 ? "it" : "them"} for next
                  time, or throw {pendingCount === 1 ? "it" : "them"} away?
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row-reverse">
              <button
                type="button"
                onClick={() => handleConfirmExit(false)}
                className="min-h-11 rounded-full bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90"
              >
                Keep for later
              </button>
              <button
                type="button"
                onClick={() => handleConfirmExit(true)}
                className="min-h-11 rounded-full border border-border px-5 text-sm text-danger transition-colors hover:bg-danger-subtle"
              >
                Throw away
              </button>
              <button
                ref={cancelButtonRef}
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="min-h-11 rounded-full px-5 text-sm text-muted-foreground transition-colors hover:text-foreground sm:mr-auto"
              >
                Keep editing
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
