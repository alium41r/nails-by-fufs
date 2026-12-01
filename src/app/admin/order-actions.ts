"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import type { QuickActionResult } from "@/components/admin/orders/action-result";
import { getAdminUser } from "@/lib/admin/auth";
import {
  canTransitionAppointment,
  canTransitionCustomOrder,
  findSlotConflicts,
  isCustomOrderStatus,
  normalizeAdminNote,
} from "@/lib/admin/lifecycle";
import { COURIER_NAME_MAX, TRACKING_NUMBER_MAX } from "@/lib/admin/message-templates";
import { isUuid } from "@/lib/admin/paths";
import { formatDate, formatTime } from "@/lib/booking";
import { ORDER_STATUS_LABELS, canMoveOrder, isOrderStatus, type OrderStatus } from "@/lib/order-status";
import { getPrisma } from "@/lib/prisma/db";

/**
 * One-tap studio actions.
 *
 * Every action re-checks the admin session itself (never trusting the page that
 * rendered the button) and returns a small result the button shows inline, so
 * the owner stays on the screen she is working through instead of being
 * bounced to another URL. They are plain `<form>` actions, so they also work
 * before JavaScript has loaded.
 *
 * Status changes on shop orders keep optimistic concurrency through
 * `orders.revision`: the button carries the revision it was drawn with, and a
 * change made elsewhere in the meantime is refused rather than overwritten.
 */

const NOT_ADMIN: QuickActionResult = { ok: false, error: "Please sign in again." };
const STALE = "This changed in another tab. The page has been refreshed — please check and try again.";

function field(data: FormData, name: string, max = 500): string {
  const value = data.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function refreshStudio() {
  // The layout carries the "needs a reply" counts, so refresh it with the pages.
  revalidatePath("/admin", "layout");
}

const ORDER_DONE_MESSAGES: Partial<Record<OrderStatus, string>> = {
  confirmed: "Order confirmed.",
  in_progress: "Marked as being made.",
  shipped: "Marked as shipped.",
  completed: "Marked as delivered.",
  cancelled: "Order cancelled.",
};

/* -------------------------------------------------------------------------- */
/* Shop orders                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Moves an order one step along its journey.
 *
 * Fields: `id`, `version` (the revision the button was drawn with), `to`, and
 * for shipping `courier` (+ `courier_other` when "Other") and `tracking_number`.
 */
export async function moveOrderAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;

  const id = field(data, "id", 64);
  const to = field(data, "to", 40);
  const rawVersion = field(data, "version", 12);
  const revision = /^\d{1,10}$/.test(rawVersion) ? Number(rawVersion) : -1;
  if (!isUuid(id) || !isOrderStatus(to) || revision < 0 || revision >= 2_147_483_647) {
    return { ok: false, error: "Reload this order and try again." };
  }

  let shipping: { courier_name: string; tracking_number: string | null; shipped_at: Date } | null = null;
  if (to === "shipped") {
    const picked = field(data, "courier", COURIER_NAME_MAX);
    const courier = picked === "Other" ? field(data, "courier_other", COURIER_NAME_MAX) : picked;
    if (!courier) return { ok: false, error: "Choose the courier you sent it with." };
    const tracking = field(data, "tracking_number", TRACKING_NUMBER_MAX);
    shipping = { courier_name: courier, tracking_number: tracking || null, shipped_at: new Date() };
  }

  const prisma = getPrisma();
  try {
    const order = await prisma.orders.findUnique({ where: { id }, select: { revision: true, status: true } });
    if (!order) return { ok: false, error: "This order could not be found." };
    if (order.revision !== revision) {
      refreshStudio();
      return { ok: false, error: STALE };
    }
    if (!isOrderStatus(order.status) || !canMoveOrder(order.status, to)) {
      const from = isOrderStatus(order.status) ? ORDER_STATUS_LABELS[order.status] : order.status;
      return { ok: false, error: `A ${from.toLowerCase()} order cannot be moved to “${ORDER_STATUS_LABELS[to]}”.` };
    }

    const result = await prisma.orders.updateMany({
      where: { id, revision, status: order.status },
      data: {
        status: to,
        status_updated_at: new Date(),
        revision: { increment: 1 },
        ...(shipping ?? {}),
      },
    });
    if (result.count === 0) {
      refreshStudio();
      return { ok: false, error: STALE };
    }
  } catch {
    return { ok: false, error: "That didn't save. Please check your connection and try again." };
  }

  refreshStudio();
  return { ok: true, message: ORDER_DONE_MESSAGES[to] ?? "Saved." };
}

/** Corrects the courier or tracking number of an order that has already left. */
export async function updateShippingAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;

  const id = field(data, "id", 64);
  if (!isUuid(id)) return { ok: false, error: "Reload this order and try again." };
  const picked = field(data, "courier", COURIER_NAME_MAX);
  const courier = picked === "Other" ? field(data, "courier_other", COURIER_NAME_MAX) : picked;
  if (!courier) return { ok: false, error: "Choose the courier you sent it with." };
  const tracking = field(data, "tracking_number", TRACKING_NUMBER_MAX);

  try {
    const result = await getPrisma().orders.updateMany({
      where: { id, status: { in: ["shipped", "completed"] } },
      data: { courier_name: courier, tracking_number: tracking || null },
    });
    if (result.count === 0) return { ok: false, error: "Only shipped orders have delivery details." };
  } catch {
    return { ok: false, error: "That didn't save. Please try again." };
  }

  refreshStudio();
  return { ok: true, message: "Delivery details saved." };
}

/** The studio's private note. Never shown to the customer. */
export async function saveOrderNoteAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;

  const id = field(data, "id", 64);
  if (!isUuid(id)) return { ok: false, error: "Reload this order and try again." };
  const note = normalizeAdminNote(data.get("admin_note"));

  try {
    const result = await getPrisma().orders.updateMany({ where: { id }, data: { admin_note: note } });
    if (result.count === 0) return { ok: false, error: "This order could not be found." };
  } catch {
    return { ok: false, error: "The note didn't save. Please try again." };
  }

  revalidatePath(`/admin/orders/${id}`);
  return { ok: true, message: "Note saved." };
}

/* -------------------------------------------------------------------------- */
/* Custom requests                                                             */
/* -------------------------------------------------------------------------- */

const CUSTOM_DONE_MESSAGES: Record<string, string> = {
  accepted: "Request accepted.",
  in_review: "Marked as reviewing.",
  declined: "Request declined.",
  pending_review: "Moved back to new.",
};

/** Fields: `id`, `expected_status` (what the button was drawn with), `status`. */
export async function setCustomOrderStatusAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;

  const id = field(data, "id", 64);
  const next = field(data, "status", 40);
  const expected = field(data, "expected_status", 40);
  if (!isUuid(id) || !isCustomOrderStatus(next) || !isCustomOrderStatus(expected)) {
    return { ok: false, error: "Reload this request and try again." };
  }
  if (!canTransitionCustomOrder(expected, next)) {
    return { ok: false, error: "This request can't be moved there." };
  }

  try {
    const result = await getPrisma().custom_order_requests.updateMany({
      where: { id, status: expected },
      data: { status: next, status_updated_at: new Date() },
    });
    if (result.count === 0) {
      refreshStudio();
      return { ok: false, error: STALE };
    }
  } catch {
    return { ok: false, error: "That didn't save. Please try again." };
  }

  refreshStudio();
  return { ok: true, message: CUSTOM_DONE_MESSAGES[next] ?? "Saved." };
}

export async function saveCustomOrderNoteAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;

  const id = field(data, "id", 64);
  if (!isUuid(id)) return { ok: false, error: "Reload this request and try again." };
  const note = normalizeAdminNote(data.get("admin_note"));

  try {
    const result = await getPrisma().custom_order_requests.updateMany({ where: { id }, data: { admin_note: note } });
    if (result.count === 0) return { ok: false, error: "This request could not be found." };
  } catch {
    return { ok: false, error: "The note didn't save. Please try again." };
  }

  revalidatePath(`/admin/custom-orders/${id}`);
  return { ok: true, message: "Note saved." };
}

/* -------------------------------------------------------------------------- */
/* Booking requests (quick decisions from the Today board)                     */
/* -------------------------------------------------------------------------- */

const isoDate = (value: Date) => value.toISOString().slice(0, 10);

/**
 * Confirms or declines a new booking request in one tap.
 *
 * Confirming applies the same rule as the Bookings screen: two confirmed
 * appointments cannot share a date and time. The partial unique index
 * `appointment_requests_confirmed_slot_key` backs that up if two taps race.
 */
export async function decideAppointmentAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;

  const id = field(data, "id", 64);
  const next = field(data, "status", 40);
  const expected = field(data, "expected_status", 40);
  if (!isUuid(id) || (next !== "confirmed" && next !== "declined")) {
    return { ok: false, error: "Reload this booking and try again." };
  }

  const prisma = getPrisma();
  try {
    const request = await prisma.appointment_requests.findUnique({
      where: { id },
      select: { status: true, preferred_date: true, preferred_time: true },
    });
    if (!request) return { ok: false, error: "This booking could not be found." };
    if (expected && request.status !== expected) {
      refreshStudio();
      return { ok: false, error: STALE };
    }
    if (!canTransitionAppointment(request.status, next)) {
      return { ok: false, error: "This booking can't be moved there." };
    }

    const date = isoDate(request.preferred_date);
    const when = `${formatDate(date, { short: true })} at ${formatTime(request.preferred_time)}`;
    if (next === "confirmed") {
      const sameSlot = await prisma.appointment_requests.findMany({
        where: { status: "confirmed", preferred_date: request.preferred_date, preferred_time: request.preferred_time },
        select: { id: true, status: true, name: true, preferred_date: true, preferred_time: true },
      });
      const conflicts = findSlotConflicts(
        sameSlot.map((row) => ({ ...row, preferred_date: isoDate(row.preferred_date) })),
        { id, preferred_date: date, preferred_time: request.preferred_time },
      );
      if (conflicts.length > 0) {
        return { ok: false, error: `${conflicts[0].name} is already booked for ${when}.` };
      }
    }

    const result = await prisma.appointment_requests.updateMany({
      where: { id, status: request.status },
      data: { status: next, status_updated_at: new Date() },
    });
    if (result.count === 0) {
      refreshStudio();
      return { ok: false, error: STALE };
    }

    refreshStudio();
    return { ok: true, message: next === "confirmed" ? `Booked for ${when}.` : "Booking declined." };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "Another appointment was just confirmed for that time." };
    }
    return { ok: false, error: "That didn't save. Please try again." };
  }
}
