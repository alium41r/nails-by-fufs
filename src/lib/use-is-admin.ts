"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the current visitor is signed in as a studio admin.
 *
 * Customers never sign in, so they never carry a Supabase auth cookie
 * (`sb-<project>-auth-token`, possibly split into `.0`, `.1` chunks). Only when
 * that cookie is present does this ask the server (`/api/admin/session`), which
 * answers with a bare boolean. The answer is kept for the rest of the visit so
 * moving between pages never asks twice.
 *
 * The real protection is unchanged: every admin page and action checks the
 * allowlist on the server. This only decides whether to *show* a shortcut.
 */

type State = boolean | null;

let state: State = null;
let started = false;
const listeners = new Set<() => void>();
const CACHE_KEY = "nails-by-fufs-is-admin";

function hasAuthCookie(): boolean {
  return document.cookie.split(";").some((part) => /^\s*sb-[^=]+-auth-token(\.\d+)?=/.test(part));
}

function set(value: boolean) {
  state = value;
  try {
    window.sessionStorage.setItem(CACHE_KEY, value ? "1" : "0");
  } catch {
    // Storage unavailable — the in-memory value still holds for this page.
  }
  for (const listener of listeners) listener();
}

function start() {
  if (started) return;
  started = true;
  if (!hasAuthCookie()) {
    state = false;
    return;
  }
  try {
    const cached = window.sessionStorage.getItem(CACHE_KEY);
    if (cached === "1" || cached === "0") state = cached === "1";
  } catch {
    // ignore
  }
  fetch("/api/admin/session", { credentials: "same-origin", cache: "no-store" })
    .then((response) => (response.ok ? response.json() : { admin: false }))
    .then((body: { admin?: unknown }) => set(body.admin === true))
    .catch(() => set(false));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  start();
  return () => listeners.delete(listener);
}

export function useIsAdmin(): boolean {
  return useSyncExternalStore(subscribe, () => state === true, () => false);
}
