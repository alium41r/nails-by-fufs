/**
 * Order & request tracking — pure helpers shared by the tracking pages, the
 * "find my order" lookup and the checkout confirmation.
 *
 * No database, no React, no `server-only`: everything here is plain data in,
 * plain data out, so it is unit-tested directly (tests/tracking.test.ts).
 *
 * ## How a customer proves a request is theirs
 *
 * 1. The private link (`/track/{kind}/{token}`) — the token is a random UUID the
 *    request was created with, so holding the link is the proof.
 * 2. Or, on `/track`, the 8-character reference (the first 8 hex characters of
 *    the row id, see `shortReference`) **plus** the phone number or email used.
 *    Both must match; a miss always gets the same generic answer.
 */

import { formatTime, isDate, isTime } from "@/lib/booking";
import {
  ORDER_STATUS_CUSTOMER,
  ORDER_STEPS,
  isOrderStatus,
  orderStepIndex,
  type OrderStatus,
} from "@/lib/order-status";

export type TrackKind = "order" | "custom" | "booking";
export const TRACK_KINDS: readonly TrackKind[] = ["order", "custom", "booking"];

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isTrackKind(value: unknown): value is TrackKind {
  return typeof value === "string" && (TRACK_KINDS as readonly string[]).includes(value);
}

export function isTrackingToken(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

/**
 * The private tracking page. Same shape as `trackingPath` in
 * `@/lib/my-requests`, which is a client module and cannot be called on the
 * server.
 */
export function trackPath(kind: TrackKind, token: string): string {
  return `/track/${kind}/${token.toLowerCase()}`;
}

export const TRACK_KIND_LABEL: Record<TrackKind, string> = {
  order: "Order",
  custom: "Custom set",
  booking: "Appointment",
};

/* -------------------------------------------------------------------------- */
/* Reference + contact matching                                                */
/* -------------------------------------------------------------------------- */

/**
 * Normalises what a customer typed as their reference.
 *
 * Accepts "3F9A12BC", "3f9a 12bc", "#3F9A-12BC". Returns the 8 upper-case hex
 * characters, or null when it cannot be a reference.
 */
export function normaliseReference(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 40) return null;
  const cleaned = raw.trim().replace(/^#/, "").replace(/[\s-]/g, "").toUpperCase();
  return /^[0-9A-F]{8}$/.test(cleaned) ? cleaned : null;
}

/**
 * The id range a reference covers.
 *
 * A reference is the id's first 8 hex characters, which are exactly the part
 * before the first dash, so every matching UUID sorts between these bounds.
 * Postgres orders `uuid` byte-wise, which is the same as the hex text order.
 */
export function referenceIdRange(reference: string): { gte: string; lte: string } {
  const prefix = reference.toLowerCase();
  return {
    gte: `${prefix}-0000-0000-0000-000000000000`,
    lte: `${prefix}-ffff-ffff-ffff-ffffffffffff`,
  };
}

/** True when the row id starts with the reference. */
export function idMatchesReference(id: string, reference: string): boolean {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase() === reference.toUpperCase();
}

/**
 * The comparable part of a phone number: its last 10 digits.
 *
 * `0300 1234567`, `+92 300 1234567`, `0092-300-1234567` and `3001234567` all
 * become `3001234567`. Returns null for fewer than 7 digits.
 */
export function phoneKey(raw: string | null | undefined): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (digits.length < 7) return null;
  return digits.slice(-10);
}

export function phonesMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = phoneKey(a);
  const right = phoneKey(b);
  return left !== null && left === right;
}

export function emailsMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = (a ?? "").trim().toLowerCase();
  const right = (b ?? "").trim().toLowerCase();
  return left.length > 0 && left === right;
}

export type ContactProof = { type: "email"; value: string } | { type: "phone"; value: string };

/** Reads the "phone number or email" box. Null when it is neither. */
export function parseContactProof(raw: unknown): ContactProof | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value || value.length > 254) return null;
  if (value.includes("@")) {
    return EMAIL_PATTERN.test(value) ? { type: "email", value: value.toLowerCase() } : null;
  }
  if (!/^[+()\d\s.-]+$/.test(value)) return null;
  return phoneKey(value) ? { type: "phone", value } : null;
}

/** True when the proof matches one of the contact details stored on a request. */
export function contactMatches(
  proof: ContactProof,
  stored: { phone?: string | null; email?: string | null },
): boolean {
  return proof.type === "email" ? emailsMatch(proof.value, stored.email) : phonesMatch(proof.value, stored.phone);
}

/* -------------------------------------------------------------------------- */
/* Wording                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * "PKR 9,000" — a short rupee amount for messages and one-line summaries.
 *
 * Built by hand (not Intl) so the server and the browser always agree.
 */
export function compactPrice(minor: number): string {
  const negative = minor < 0;
  const abs = Math.abs(Math.round(minor));
  const rupees = Math.floor(abs / 100);
  const paisa = abs % 100;
  const grouped = String(rupees).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}PKR ${grouped}${paisa ? `.${String(paisa).padStart(2, "0")}` : ""}`;
}

export function setCount(quantity: number): string {
  return `${quantity} ${quantity === 1 ? "set" : "sets"}`;
}

/** "2 sets · PKR 9,000", or "2 sets · price to confirm" when a set needs a quote. */
export function orderSummaryLine(quantity: number, totalMinor: number | null): string {
  return `${setCount(quantity)} · ${totalMinor === null ? "price to confirm" : compactPrice(totalMinor)}`;
}

/** "Hi Fufs! I just placed order 3F9A12BC (2 sets, PKR 9,000). Name: Ayesha." */
export function orderPlacedMessage(input: {
  reference: string;
  quantity: number;
  totalMinor: number | null;
  name: string;
}): string {
  const total = input.totalMinor === null ? "price to confirm" : compactPrice(input.totalMinor);
  const name = input.name.trim().split(/\s+/)[0];
  return `Hi Fufs! I just placed order ${input.reference} (${setCount(input.quantity)}, ${total}).${name ? ` Name: ${name}.` : ""}`;
}

const KIND_NOUN: Record<TrackKind, string> = {
  order: "order",
  custom: "custom set request",
  booking: "appointment",
};

/** "Hi Fufs! I'm asking about my order 3F9A12BC." */
export function trackingMessage(kind: TrackKind, reference: string): string {
  return `Hi Fufs! I'm asking about my ${KIND_NOUN[kind]} ${reference}.`;
}

/* -------------------------------------------------------------------------- */
/* Timelines                                                                   */
/* -------------------------------------------------------------------------- */

export type StepState = "done" | "current" | "upcoming";
export type StepTone = "default" | "success" | "danger";

export interface TimelineStep {
  label: string;
  state: StepState;
  tone: StepTone;
}

export interface Timeline {
  steps: TimelineStep[];
  /** A headline for where the request is now. */
  title: string;
  /** One or two sentences explaining it. */
  detail: string;
  tone: StepTone;
  /** True once nothing else will happen (delivered, declined, cancelled…). */
  finished: boolean;
}

function line(labels: string[], current: number, finalTone: StepTone = "default"): TimelineStep[] {
  return labels.map((label, index) => ({
    label,
    state: index < current ? "done" : index === current ? "current" : "upcoming",
    tone: index === labels.length - 1 && index === current ? finalTone : "default",
  }));
}

export function orderTimeline(rawStatus: string): Timeline {
  const status: OrderStatus = isOrderStatus(rawStatus) ? rawStatus : "requested";
  const copy = ORDER_STATUS_CUSTOMER[status];
  const labels = ORDER_STEPS.map((step) => step.label);

  if (status === "cancelled") {
    return {
      steps: [
        { label: labels[0], state: "done", tone: "default" },
        { label: "Cancelled", state: "current", tone: "danger" },
      ],
      title: copy.title,
      detail: copy.detail,
      tone: "danger",
      finished: true,
    };
  }

  const index = orderStepIndex(status);
  const finished = status === "completed";
  return {
    steps: line(labels, index, "success"),
    title: copy.title,
    detail: copy.detail,
    tone: finished ? "success" : "default",
    finished,
  };
}

export function customTimeline(status: string): Timeline {
  switch (status) {
    case "in_review":
      return {
        steps: line(["Received", "Reviewing", "Accepted"], 1),
        title: "Fufs is reviewing your idea",
        detail: "She is looking at your design, shape and sizing, and will message you with a price and timing.",
        tone: "default",
        finished: false,
      };
    case "accepted":
      return {
        steps: line(["Received", "Reviewing", "Accepted"], 2, "success"),
        title: "Accepted",
        detail: "Fufs would love to make this set. She will message you to agree the final details and payment.",
        tone: "success",
        finished: true,
      };
    case "declined":
      return {
        steps: line(["Received", "Reviewing", "Not this time"], 2, "danger"),
        title: "Not this time",
        detail: "Fufs can't take this request on right now. Message her if you'd like to talk about another idea.",
        tone: "danger",
        finished: true,
      };
    default:
      return {
        steps: line(["Received", "Reviewing", "Accepted"], 0),
        title: "Request received",
        detail: "Fufs has your idea and will look at it soon. She usually replies on WhatsApp or by email.",
        tone: "default",
        finished: false,
      };
  }
}

export function bookingTimeline(status: string): Timeline {
  switch (status) {
    case "confirmed":
      return {
        steps: line(["Requested", "Confirmed"], 1, "success"),
        title: "You're booked",
        detail: "Your appointment is confirmed. See you at the studio!",
        tone: "success",
        finished: true,
      };
    case "declined":
      return {
        steps: line(["Requested", "Not available"], 1, "danger"),
        title: "That time isn't available",
        detail: "Fufs couldn't take this time. Message her, or pick another time on the booking page.",
        tone: "danger",
        finished: true,
      };
    default:
      return {
        steps: line(["Requested", "Confirmed"], 0),
        title: "Request received",
        detail: "Fufs will confirm your time by message soon.",
        tone: "default",
        finished: false,
      };
  }
}

/* -------------------------------------------------------------------------- */
/* Add to calendar                                                             */
/* -------------------------------------------------------------------------- */

/** Pakistan Standard Time is UTC+5 all year (no daylight saving). */
const STUDIO_UTC_OFFSET_MINUTES = 5 * 60;

function icsStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function icsText(value: string): string {
  return value
    .replace(/[\r\n]+/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .slice(0, 300);
}

/**
 * A one-event iCalendar file for a studio appointment, or null when the date or
 * time cannot be read.
 */
export function bookingCalendarFile(input: {
  uid: string;
  date: string;
  time: string;
  minutes: number;
  title: string;
  location: string;
  description?: string;
  now?: Date;
}): string | null {
  if (!isDate(input.date) || !isTime(input.time)) return null;
  const [hours, mins] = input.time.split(":").map(Number);
  const startMs =
    Date.parse(`${input.date}T00:00:00Z`) + (hours * 60 + mins - STUDIO_UTC_OFFSET_MINUTES) * 60_000;
  const minutes = Number.isFinite(input.minutes) && input.minutes > 0 ? Math.min(input.minutes, 600) : 90;
  const start = new Date(startMs);
  const end = new Date(startMs + minutes * 60_000);

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nails by Fufs//Appointments//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${icsText(input.uid)}@nailsbyfufs`,
    `DTSTAMP:${icsStamp(input.now ?? new Date())}`,
    `DTSTART:${icsStamp(start)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${icsText(input.title)}`,
    ...(input.location ? [`LOCATION:${icsText(input.location)}`] : []),
    ...(input.description ? [`DESCRIPTION:${icsText(input.description)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** "Friday 4 December · 2:30 pm" style helper for one-line summaries. */
export function bookingWhen(dateLabel: string, time: string): string {
  return `${dateLabel} · ${formatTime(time)}`;
}
