"use server";

import { revalidatePath } from "next/cache";

import type { AppointmentResult } from "@/data/appointment";
import {
  BOOKING_PAUSED_MESSAGE,
  checkRequestedSlot,
  isValidRequestToken,
  validateAppointmentRequest,
} from "@/lib/appointment-validation";
import { availabilityCalendar } from "@/lib/booking";
import { getPrisma } from "@/lib/prisma/db";
import { guardRateLimit } from "@/lib/security/rate-limit-guard";
import { getSiteContent } from "@/lib/site-content";
import { shortReference } from "@/lib/whatsapp";
import { isoToDateColumn, loadTakenSlots } from "./availability";

const SEND_FAILED =
  "We could not send your request just now. Your details are still here — please try again.";

/**
 * Server action for the /book-appointment calendar.
 *
 * A request is a request, not a booking: the studio still confirms it. But the
 * customer can only ask for a time the studio actually offers, so the chosen
 * date and time are re-checked here against the CURRENT opening hours and the
 * confirmed bookings — the calendar the browser showed may be minutes old.
 * When the time has gone, the customer gets a friendly message and a fresh
 * calendar to pick from.
 *
 * Idempotent: `request_token` is UNIQUE, so a double click or a retry with the
 * same token resolves to the existing request instead of creating a second one
 * (and is not re-checked, so a retry never turns a sent request into an error).
 */
export async function submitAppointmentRequest(raw: unknown): Promise<AppointmentResult> {
  const limit = await guardRateLimit("appointmentRequest");
  if (!limit.allowed) return { ok: false, errors: { form: limit.message } };

  const parsed = validateAppointmentRequest(raw);
  if (!parsed.ok) return { ok: false, errors: parsed.errors };
  const data = parsed.data;

  try {
    const prisma = getPrisma();

    const existing = await findByToken(data.requestToken);
    if (existing) return existing;

    const { booking } = await getSiteContent();
    if (!booking.enabled) return { ok: false, errors: { form: BOOKING_PAUSED_MESSAGE } };

    const now = new Date();
    const taken = await loadTakenSlots(now);
    const problem = checkRequestedSlot(booking, data.preferredDate, data.preferredTime, taken, now);
    if (problem) {
      return {
        ok: false,
        errors: { preferredTime: problem },
        availability: availabilityCalendar(booking, taken, now),
      };
    }

    await prisma.appointment_requests.createMany({
      skipDuplicates: true,
      data: [{
        request_token: data.requestToken,
        name: data.name,
        phone: data.phone,
        email: data.email,
        service_type: data.serviceType,
        // Date columns: UTC midnight, so the stored calendar date is exact.
        preferred_date: isoToDateColumn(data.preferredDate),
        preferred_time: data.preferredTime,
        alternate_date: data.alternateDate ? isoToDateColumn(data.alternateDate) : null,
        set_details: data.setDetails,
        notes: data.notes,
        status: "pending_review",
      }],
    });

    const created = await findByToken(data.requestToken);
    if (!created) return { ok: false, errors: { form: SEND_FAILED } };

    revalidatePath("/admin");
    revalidatePath("/admin/appointments");
    return created;
  } catch {
    return { ok: false, errors: { form: SEND_FAILED } };
  }
}

async function findByToken(token: string): Promise<AppointmentResult | null> {
  if (!isValidRequestToken(token)) return null;
  const row = await getPrisma().appointment_requests.findUnique({
    where: { request_token: token },
    select: { id: true, request_token: true },
  });
  return row ? { ok: true, id: row.id, token: row.request_token, reference: shortReference(row.id) } : null;
}
