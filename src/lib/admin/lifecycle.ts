/**
 * Admin review lifecycle for studio operations.
 *
 * Pure and dependency-free so the rules can be unit-tested and reused by both
 * the pages (what buttons to offer) and the server actions (what is actually
 * allowed). The server action is the authority; the UI only reflects it.
 *
 * Scope note: these are review states, not payment or fulfillment states. B6
 * owns anything to do with money.
 */

/* -------------------------------------------------------------------------- */
/* Custom orders                                                              */
/* -------------------------------------------------------------------------- */

export const CUSTOM_ORDER_STATUSES = ["pending_review", "in_review", "accepted", "declined"] as const;
export type CustomOrderStatus = (typeof CUSTOM_ORDER_STATUSES)[number];

export const CUSTOM_ORDER_STATUS_LABELS: Record<CustomOrderStatus, string> = {
  pending_review: "New",
  in_review: "Reviewing",
  accepted: "Accepted",
  declined: "Declined",
};

/** The big buttons on a custom request, in the order they are shown. */
export const CUSTOM_ORDER_ACTIONS: Record<CustomOrderStatus, readonly { to: CustomOrderStatus; label: string; tone: "primary" | "secondary" | "danger" }[]> = {
  pending_review: [
    { to: "accepted", label: "Accept", tone: "primary" },
    { to: "in_review", label: "Mark reviewing", tone: "secondary" },
    { to: "declined", label: "Decline", tone: "danger" },
  ],
  in_review: [
    { to: "accepted", label: "Accept", tone: "primary" },
    { to: "declined", label: "Decline", tone: "danger" },
  ],
  accepted: [{ to: "in_review", label: "Reopen", tone: "secondary" }],
  declined: [{ to: "in_review", label: "Reopen", tone: "secondary" }],
};

/**
 * Review/accept/decline, and reopening a decision that was made by mistake.
 * A decided request cannot jump straight to the other decision: it goes back
 * through review first, so an accidental click is always visible and undoable.
 */
const CUSTOM_ORDER_TRANSITIONS: Record<CustomOrderStatus, readonly CustomOrderStatus[]> = {
  pending_review: ["in_review", "accepted", "declined"],
  in_review: ["accepted", "declined", "pending_review"],
  accepted: ["in_review"],
  declined: ["in_review"],
};

export function isCustomOrderStatus(value: unknown): value is CustomOrderStatus {
  return typeof value === "string" && (CUSTOM_ORDER_STATUSES as readonly string[]).includes(value);
}

export function canTransitionCustomOrder(from: string, to: CustomOrderStatus): boolean {
  if (!isCustomOrderStatus(from)) return false;
  return CUSTOM_ORDER_TRANSITIONS[from].includes(to);
}

export function customOrderNextStatuses(from: string): readonly CustomOrderStatus[] {
  return isCustomOrderStatus(from) ? CUSTOM_ORDER_TRANSITIONS[from] : [];
}

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

/**
 * The customer's "needed by" as a calendar date, when it can be read as one.
 *
 * The custom form stores the date in words ("Sunday 20 December 2026"); older
 * requests may hold free text ("Wedding weekend"), which returns null and is
 * shown as typed.
 */
export function parseNeededBy(value: string | null | undefined): string | null {
  const text = (value ?? "").trim();
  if (!text) return null;
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return text;
  const words = text.toLowerCase().match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)\s+(\d{4})\b/);
  if (!words) return null;
  const month = MONTHS.findIndex((name) => name === words[2] || name.slice(0, 3) === words[2]);
  const day = Number(words[1]);
  if (month < 0 || day < 1 || day > 31) return null;
  return `${words[3]}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * A WhatsApp number the customer gave. There is no phone column on custom
 * requests, so the form appends a "WhatsApp: 0300 1234567" line to the notes.
 */
export function extractWhatsAppFromNotes(notes: string | null | undefined): string | null {
  const match = (notes ?? "").match(/WhatsApp:\s*([+\d][\d\s()-]{6,24}\d)/i);
  return match ? match[1].trim() : null;
}

/* -------------------------------------------------------------------------- */
/* Appointments                                                               */
/* -------------------------------------------------------------------------- */

export const APPOINTMENT_STATUSES = ["pending_review", "confirmed", "declined"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending_review: "Pending review",
  confirmed: "Confirmed",
  declined: "Declined",
};

const APPOINTMENT_TRANSITIONS: Record<AppointmentStatus, readonly AppointmentStatus[]> = {
  pending_review: ["confirmed", "declined"],
  confirmed: ["declined", "pending_review"],
  declined: ["pending_review"],
};

export function isAppointmentStatus(value: unknown): value is AppointmentStatus {
  return typeof value === "string" && (APPOINTMENT_STATUSES as readonly string[]).includes(value);
}

export function canTransitionAppointment(from: string, to: AppointmentStatus): boolean {
  if (!isAppointmentStatus(from)) return false;
  return APPOINTMENT_TRANSITIONS[from].includes(to);
}

export function appointmentNextStatuses(from: string): readonly AppointmentStatus[] {
  return isAppointmentStatus(from) ? APPOINTMENT_TRANSITIONS[from] : [];
}

/* -------------------------------------------------------------------------- */
/* Slot conflicts                                                             */
/* -------------------------------------------------------------------------- */

export interface AppointmentSlot {
  id: string;
  /** YYYY-MM-DD */
  preferred_date: string;
  /** HH:mm */
  preferred_time: string;
  status: string;
  name?: string;
}

export interface SlotTarget {
  id: string;
  preferred_date: string;
  preferred_time: string;
}

/**
 * Confirmed appointments occupying the same requested date and time as the
 * target, excluding the target itself.
 *
 * Deliberately narrow: this is the one business rule the studio has actually
 * decided (two confirmed appointments cannot share a slot). It is not an
 * availability system — there are no working hours, durations or time slots, and
 * an empty result does not mean the studio is free.
 */
export function findSlotConflicts<T extends AppointmentSlot>(
  existing: readonly T[],
  target: SlotTarget,
): T[] {
  return existing.filter(
    (row) =>
      row.id !== target.id &&
      row.status === "confirmed" &&
      row.preferred_date === target.preferred_date &&
      row.preferred_time === target.preferred_time,
  );
}

export function describeSlot(date: string, time: string): string {
  return `${date} at ${time}`;
}

/* -------------------------------------------------------------------------- */
/* Admin note                                                                 */
/* -------------------------------------------------------------------------- */

export const ADMIN_NOTE_MAX = 2000;

/** Internal studio note. Never sent to the customer, so it is trimmed and capped. */
export function normalizeAdminNote(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  return trimmed.slice(0, ADMIN_NOTE_MAX);
}
