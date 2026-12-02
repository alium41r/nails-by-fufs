"use client";

import { useSyncExternalStore } from "react";

/**
 * The one-line save status the Studio toolbar shows ("Saving…", "Saved",
 * or what went wrong) for edits made straight on the page.
 */
export type SaveStatus =
  | { state: "idle" }
  | { state: "saving" }
  | { state: "saved"; message: string }
  | { state: "error"; message: string };

let status: SaveStatus = { state: "idle" };
let pending = 0;
let clearTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function set(next: SaveStatus) {
  status = next;
  for (const listener of listeners) listener();
}

export const saveStatus = {
  start() {
    pending += 1;
    if (clearTimer) clearTimeout(clearTimer);
    set({ state: "saving" });
  },
  finish(result: { ok: true; message: string } | { ok: false; error: string }) {
    pending = Math.max(0, pending - 1);
    if (clearTimer) clearTimeout(clearTimer);
    if (!result.ok) {
      set({ state: "error", message: result.error });
      clearTimer = setTimeout(() => set({ state: "idle" }), 8000);
      return;
    }
    if (pending > 0) return;
    set({ state: "saved", message: result.message });
    clearTimer = setTimeout(() => set({ state: "idle" }), 2500);
  },
};

const IDLE: SaveStatus = { state: "idle" };

export function useSaveStatus(): SaveStatus {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => status,
    () => IDLE,
  );
}
