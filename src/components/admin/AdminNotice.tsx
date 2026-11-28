"use client";

import { useEffect, useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Check, TriangleAlert, X } from "lucide-react";

export function AdminNotice() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const saved = searchParams.get("saved");
  const error = searchParams.get("error");
  const search = searchParams.toString();

  const dismiss = useCallback(() => {
    const next = new URLSearchParams(search);
    next.delete("saved");
    next.delete("error");
    const query = next.toString();
    window.history.replaceState(null, "", `${pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }, [pathname, search]);

  useEffect(() => {
    if (!saved || error) return;
    const timer = window.setTimeout(dismiss, 5500);
    return () => window.clearTimeout(timer);
  }, [dismiss, error, saved]);

  if (!saved && !error) return null;

  const Icon = error ? TriangleAlert : Check;
  const label = error || (saved === "1" ? "Changes saved." : saved);
  return (
    <div
      role={error ? "alert" : "status"}
      className={error
        ? "fixed inset-x-4 bottom-4 z-[70] flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800 shadow-lg sm:inset-x-auto sm:right-6 sm:bottom-6 sm:max-w-sm dark:border-rose-900/50 dark:bg-rose-950 dark:text-rose-300"
        : "fixed inset-x-4 bottom-4 z-[70] flex items-center gap-3 rounded-xl border border-border bg-surface p-3 text-sm text-foreground shadow-lg sm:inset-x-auto sm:right-6 sm:bottom-6"}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1 leading-relaxed">{label}</span>
      <button type="button" onClick={dismiss} aria-label="Dismiss message" className="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
