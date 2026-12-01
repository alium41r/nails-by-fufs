import { getSiteContent } from "@/lib/site-content";
import { bookingCalendarFile, isTrackingToken } from "@/lib/tracking";
import { getTrackedBooking } from "@/lib/tracking-server";

/**
 * "Add to calendar" for a studio appointment: a one-event .ics file.
 *
 * Scoped by the booking's private token like the tracking page itself, and
 * contains only what that page shows (date, time, studio location).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ kind: string; token: string }> }) {
  const { kind, token } = await params;
  if (kind !== "booking" || !isTrackingToken(token)) return new Response("Not found", { status: 404 });

  const [booking, content] = await Promise.all([getTrackedBooking(token), getSiteContent()]);
  if (!booking || booking.status === "declined") return new Response("Not found", { status: 404 });

  const file = bookingCalendarFile({
    uid: `booking-${booking.reference}`,
    date: booking.date,
    time: booking.time,
    minutes: content.booking.slotMinutes,
    title: "Nails by Fufs — studio appointment",
    location: content.booking.location,
    description: `${booking.service}. Reference ${booking.reference}.`,
  });
  if (!file) return new Response("Not found", { status: 404 });

  return new Response(file, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="nails-by-fufs-${booking.reference}.ics"`,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
}
