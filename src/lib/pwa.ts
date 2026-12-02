"use client";

import { useSyncExternalStore } from "react";

/**
 * Install-to-home-screen state, shared by every "Install the app" button.
 *
 * - Android Chrome, Samsung Internet and desktop Chrome/Edge fire
 *   `beforeinstallprompt`; it is captured as early as possible (the event can
 *   fire before any button mounts) and replayed when the button is tapped.
 * - iPhone and iPad never fire it — Safari only installs through Share → Add to
 *   Home Screen — so the button shows those two steps instead.
 * - Once the site runs as an installed app (`display-mode: standalone`), no
 *   button is shown at all.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export interface PwaState {
  /** The browser can show its own install dialog right now. */
  canPrompt: boolean;
  /** iPhone / iPad, where installing is a manual Share → Add to Home Screen. */
  isIOS: boolean;
  /** Android, where a browser without an install prompt can still add a shortcut. */
  isAndroid: boolean;
  /** Already running as an installed app. */
  isStandalone: boolean;
}

const SERVER_STATE: PwaState = { canPrompt: false, isIOS: false, isAndroid: false, isStandalone: false };

let deferred: BeforeInstallPromptEvent | null = null;
let state: PwaState = SERVER_STATE;
let initialised = false;
const listeners = new Set<() => void>();

function compute(): PwaState {
  const ua = navigator.userAgent;
  const isAndroid = /Android/i.test(ua);
  // iPadOS reports itself as a Mac, so a "Mac" with a touch screen is an iPad.
  const isIOS =
    !isAndroid && (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return { canPrompt: deferred !== null, isIOS, isAndroid, isStandalone };
}

function update() {
  state = compute();
  for (const listener of listeners) listener();
}

/** Called once from the root layout so the install event is never missed. */
export function initPwa() {
  if (initialised || typeof window === "undefined") return;
  initialised = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    update();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    update();
  });
  state = compute();
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const event = deferred;
  deferred = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  update();
  return outcome === "accepted";
}

function subscribe(listener: () => void) {
  initPwa();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePwa(): PwaState {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}
