"use client";

import { useSyncExternalStore } from "react";

/**
 * "My requests" — the orders, custom requests and bookings this device has sent.
 *
 * Customers have no accounts. Remembering each submission's private tracking
 * link on the device means the tracking page can list everything they have sent
 * without them typing a reference. The link itself is the only credential: it
 * carries the unguessable token the request was created with.
 */

export type RequestKind = "order" | "custom" | "booking";

export interface MyRequest {
  kind: RequestKind;
  /** The private token the request was stored with. */
  token: string;
  /** Short human reference, e.g. "3F9A12BC". */
  reference: string;
  /** One line, e.g. "2 sets · PKR 9,000" or "Fri 4 Dec, 2 pm". */
  summary: string;
  /** ISO timestamp. */
  createdAt: string;
}

const STORAGE_KEY = "nails-by-fufs-my-requests";
const MAX_REQUESTS = 30;
const listeners = new Set<() => void>();
let cache: MyRequest[] = [];
let loaded = false;

const TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The private tracking page for a request. */
export function trackingPath(kind: RequestKind, token: string): string {
  return `/track/${kind}/${token}`;
}

function isRequest(value: unknown): value is MyRequest {
  if (!value || typeof value !== "object") return false;
  const raw = value as Record<string, unknown>;
  return (
    (raw.kind === "order" || raw.kind === "custom" || raw.kind === "booking") &&
    typeof raw.token === "string" && TOKEN_PATTERN.test(raw.token) &&
    typeof raw.reference === "string" && raw.reference.length <= 20 &&
    typeof raw.summary === "string" && raw.summary.length <= 200 &&
    typeof raw.createdAt === "string"
  );
}

function read(): MyRequest[] {
  if (loaded) return cache;
  loaded = true;
  try {
    const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    cache = Array.isArray(raw) ? raw.filter(isRequest).slice(0, MAX_REQUESTS) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const EMPTY: MyRequest[] = [];

/** Adds (or refreshes) a request at the top of the list. */
export function rememberRequest(request: Omit<MyRequest, "createdAt"> & { createdAt?: string }) {
  const entry: MyRequest = { ...request, createdAt: request.createdAt ?? new Date().toISOString() };
  if (!isRequest(entry)) return;
  cache = [entry, ...read().filter((item) => item.token !== entry.token)].slice(0, MAX_REQUESTS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Storage unavailable — the receipt still shows the link.
  }
  for (const listener of listeners) listener();
}

export function forgetRequest(token: string) {
  cache = read().filter((item) => item.token !== token);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // ignore
  }
  for (const listener of listeners) listener();
}

export function useMyRequests(): MyRequest[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
