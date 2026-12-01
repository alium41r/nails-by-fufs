"use client";

import { useCallback, useSyncExternalStore } from "react";

import { parseFitProfile, type FitProfile } from "@/lib/fit-profile";

/**
 * The customer's saved fit, remembered on this device.
 *
 * One shared store so every product page, the bag and checkout update together
 * the moment the Fit Finder saves. Storage can be unavailable (private mode,
 * blocked site data), in which case the profile simply lives for the session.
 */

const STORAGE_KEY = "nails-by-fufs-fit-profile";
const listeners = new Set<() => void>();
let current: FitProfile | null = null;
let loaded = false;

function load(): FitProfile | null {
  if (loaded) return current;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    current = raw ? parseFitProfile(JSON.parse(raw)) : null;
  } catch {
    current = null;
  }
  return current;
}

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    loaded = false;
    load();
    emit();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveFitProfile(profile: FitProfile | null) {
  current = profile ? parseFitProfile(profile) : null;
  loaded = true;
  try {
    if (current) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage unavailable: keep the in-memory copy for this visit.
  }
  emit();
}

/**
 * `profile` is null until hydrated and when nothing is saved; `hydrated` tells
 * the two apart so a UI can avoid flashing "no profile" on first paint.
 */
export function useFitProfile(): {
  profile: FitProfile | null;
  hydrated: boolean;
  save: (profile: FitProfile | null) => void;
} {
  const profile = useSyncExternalStore(subscribe, load, () => null);
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const save = useCallback((next: FitProfile | null) => saveFitProfile(next), []);
  return { profile, hydrated, save };
}
