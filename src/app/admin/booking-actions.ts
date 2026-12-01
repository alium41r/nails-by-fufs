"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import { getAdminUser } from "@/lib/admin/auth";
import {
  APPOINTMENT_STATUS_LABELS,
  canTransitionAppointment,
  findSlotConflicts,
  isAppointmentStatus,
  normalizeAdminNote,
} from "@/lib/admin/lifecycle";
import { isUuid } from "@/lib/admin/paths";
import { formatDate, formatTime } from "@/lib/booking";
import { getPrisma } from "@/lib/prisma/db";

/**
 * One-tap booking actions for the Bookings agenda and detail screen.
 *
 * They return a result instead of redirecting, so a Confirm / Decline button
 * can show its outcome in place. Every action re-checks that the caller is an
 * admin before reading or writing anything.
 */

export type BookingActionResult = { ok: true; message: string } | { ok: false; error: string };

const NOT_ADMIN: BookingActionResult = { ok: false, error: "Please sign in again to make changes." };
const CHANGED: BookingActionResult = {
  ok: false,
  error: "This booking changed a moment ago. The page has been refreshed — please check it and try again.",
};

const isoDate = (value: Date) => value.toISOString().slice(0, 10);
const when = (date: string, time: string) => `${formatDate(date)} at ${formatTime(time)}`;

const DONE_MESSAGE: Record<string, string> = {
  confirmed: "Confirmed. Send them the confirmation on WhatsApp below.",
  declined: "Declined. You can let them know on WhatsApp below.",
  pending_review: "Moved back to requests.",
};

function refresh(id: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/appointments");
  revalidatePath(`/admin/appointments/${id}`);
  // Confirming or releasing a time changes what the booking page offers.
  revalidatePath("/book-appointment");
}

/**
 * Moves a booking to `status`.
 *
 * Confirming checks for a clash first: if another CONFIRMED appointment holds
 * the same date and time, nothing changes and the owner is told who has it.
 * The partial unique index `appointment_requests_confirmed_slot_key` enforces
 * the same rule when two confirmations race, and that violation is reported as
 * the same friendly clash rather than an error.
 *
 * `expectedStatus` guards against acting on a stale screen.
 */
export async function setAppointmentStatus(input: {
  id: string;
  status: string;
  expectedStatus: string;
}): Promise<BookingActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;

  const { id, status: next, expectedStatus } = input ?? {};
  if (typeof id !== "string" || !isUuid(id) || !isAppointmentStatus(next)) {
    return { ok: false, error: "That change could not be made. Please reload and try again." };
  }

  const prisma = getPrisma();
  let request;
  try {
    request = await prisma.appointment_requests.findUnique({
      where: { id },
      select: { status: true, preferred_date: true, preferred_time: true },
    });
  } catch {
    return { ok: false, error: "The booking could not be loaded. Please try again." };
  }
  if (!request) return { ok: false, error: "That booking no longer exists." };
  if (request.status !== expectedStatus) {
    refresh(id);
    return CHANGED;
  }
  if (request.status === next) return { ok: true, message: "Already up to date." };
  if (!canTransitionAppointment(request.status, next)) {
    const from = isAppointmentStatus(request.status) ? APPOINTMENT_STATUS_LABELS[request.status] : request.status;
    return { ok: false, error: `A booking that is "${from}" can't be moved to "${APPOINTMENT_STATUS_LABELS[next]}".` };
  }

  const date = isoDate(request.preferred_date);
  const time = request.preferred_time;

  if (next === "confirmed") {
    const sameSlot = await prisma.appointment_requests.findMany({
      where: { status: "confirmed", preferred_date: request.preferred_date, preferred_time: time },
      select: { id: true, status: true, name: true, preferred_time: true, preferred_date: true },
    });
    const conflicts = findSlotConflicts(
      sameSlot.map((row) => ({ ...row, preferred_date: isoDate(row.preferred_date) })),
      { id, preferred_date: date, preferred_time: time },
    );
    if (conflicts.length > 0) {
      return {
        ok: false,
        error: `${conflicts[0].name} is already confirmed for ${when(date, time)}. Decline or move that booking first.`,
      };
    }
  }

  try {
    const result = await prisma.appointment_requests.updateMany({
      where: { id, status: request.status },
      data: { status: next, status_updated_at: new Date() },
    });
    if (result.count === 0) {
      refresh(id);
      return CHANGED;
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: `Another booking was just confirmed for ${when(date, time)}.` };
    }
    return { ok: false, error: "The change could not be saved. Please try again." };
  }

  refresh(id);
  return { ok: true, message: DONE_MESSAGE[next] ?? "Saved." };
}

/** Saves the private note on a booking. Never shown to the customer. */
export async function saveAppointmentNote(input: { id: string; note: string }): Promise<BookingActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;

  const { id, note } = input ?? {};
  if (typeof id !== "string" || !isUuid(id)) {
    return { ok: false, error: "That note could not be saved. Please reload and try again." };
  }

  try {
    const result = await getPrisma().appointment_requests.updateMany({
      where: { id },
      data: { admin_note: normalizeAdminNote(note) },
    });
    if (result.count === 0) return { ok: false, error: "That booking no longer exists." };
  } catch {
    return { ok: false, error: "The note could not be saved. Please try again." };
  }

  revalidatePath(`/admin/appointments/${id}`);
  return { ok: true, message: "Note saved." };
}
