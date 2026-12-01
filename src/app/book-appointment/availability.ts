import "server-only";

import { slotKey, studioNow } from "@/lib/booking";
import { getPrisma } from "@/lib/prisma/db";

/** "YYYY-MM-DD" for a Postgres `date` column (Prisma returns UTC midnight). */
export function dateColumnToIso(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** A "YYYY-MM-DD" date as the UTC-midnight Date a `date` column expects. */
export function isoToDateColumn(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

/**
 * The confirmed appointment slots from today (Lahore) onwards, as
 * "YYYY-MM-DD HH:mm" keys.
 *
 * Only the date and time are read — never a name, phone or note — so the
 * result is safe to hand to the public booking page.
 */
export async function loadTakenSlots(now: Date = new Date()): Promise<Set<string>> {
  const { date: today } = studioNow(now);
  const rows = await getPrisma().appointment_requests.findMany({
    where: { status: "confirmed", preferred_date: { gte: isoToDateColumn(today) } },
    select: { preferred_date: true, preferred_time: true },
  });
  return new Set(rows.map((row) => slotKey(dateColumnToIso(row.preferred_date), row.preferred_time)));
}
