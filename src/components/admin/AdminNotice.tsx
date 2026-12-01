"use client";

import { useEffect, useCallback, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Check, TriangleAlert, X } from "lucide-react";

import { STUDIO_TOAST_EVENT } from "@/components/admin/orders/toast";

/**
 * The studio's one toast.
 *
 * Shows `?saved=` / `?error=` left by redirecting actions, and the messages
 * one-tap buttons announce (`announce()` in `orders/toast.ts`). Sits above the
 * phone tab bar.
 */
export function AdminNotice() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const saved = searchParams.get("saved");
  const error = searchParams.get("error");
  const search = searchParams.toString();
  const [announced, setAnnounced] = useState<{ message: string; key: number } | null>(null);

  useEffect(() => {
    const onToast = (event: Event) => {
      const message = (event as CustomEvent<string>).detail;
      if (typeof message === "string" && message) setAnnounced({ message, key: Date.now() });
    };
    window.addEventListener(STUDIO_TOAST_EVENT, onToast);
    return () => window.removeEventListener(STUDIO_TOAST_EVENT, onToast);
  }, []);

  const dismiss = useCallback(() => {
    setAnnounced(null);
    const next = new URLSearchParams(search);
    if (!next.has("saved") && !next.has("error")) return;
    next.delete("saved");
    next.delete("error");
    const query = next.toString();
    window.history.replaceState(null, "", `${pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }, [pathname, search]);

  const showingSuccess = Boolean(announced) || (Boolean(saved) && !error);
  useEffect(() => {
    if (!showingSuccess) return;
    const timer = window.setTimeout(dismiss, 4500);
    return () => window.clearTimeout(timer);
  }, [dismiss, showingSuccess, announced?.key]);

  if (!saved && !error && !announced) return null;

  const isError = Boolean(error) && !announced;
  const Icon = isError ? TriangleAlert : Check;
  const label = announced?.message ?? (error || (saved === "1" ? "Changes saved." : saved));
  return (
    <div
      key={announced?.key ?? "url"}
      role={isError ? "alert" : "status"}
      className={
        "fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[70] flex items-start gap-3 rounded-xl border p-3.5 text-sm shadow-lg animate-rise sm:inset-x-auto sm:right-6 sm:max-w-sm lg:bottom-6 " +
        (isError
          ? "border-danger/30 bg-danger-subtle text-danger"
          : "border-border bg-surface text-foreground")
      }
    >
      <Icon className={"mt-0.5 size-4 shrink-0 " + (isError ? "" : "text-success")} aria-hidden="true" />
      <span className="min-w-0 flex-1 leading-relaxed">{label}</span>
      <button type="button" onClick={dismiss} aria-label="Dismiss message" className="-my-1 grid size-8 shrink-0 place-items-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10">
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
