"use client";

import { useEffect } from "react";

import { initPwa } from "@/lib/pwa";

/**
 * Registers the service worker (production only — in development it would only
 * get in the way of hot reloading) and starts listening for the browser's
 * install prompt as early as possible. Renders nothing.
 */
export function PwaRegister() {
  useEffect(() => {
    initPwa();
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Installing is a nice-to-have; the site works the same without it.
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
