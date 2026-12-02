import Link from "next/link";
import { notFound } from "next/navigation";
import { Phone, TriangleAlert } from "lucide-react";

import { BookingNoteForm } from "@/components/admin/booking/BookingNoteForm";
import { telHref } from "@/components/admin/booking/BookingRow";
import { BookingStatusButtons } from "@/components/admin/booking/BookingStatusButtons";
import { BookingMessagePicker, WhatsAppLinkButton } from "@/components/admin/booking/BookingWhatsApp";
import { bookingPageUrl } from "@/components/admin/booking/server";
import {
  AdminFieldList,
  AdminPageHeader,
  AdminSection,
  StatusPill,
  type StatusTone,
} from "@/components/admin/ui/primitives";
import { adminButtonClass } from "@/components/admin/ui/controls";
import { serviceName } from "@/data/appointment";
import { requireAdmin } from "@/lib/admin/auth";
import { bookingMessages, suggestedBookingMessage } from "@/lib/admin/booking-messages";
import { findSlotConflicts } from "@/lib/admin/lifecycle";
import { isUuid } from "@/lib/admin/paths";
import { addDays, formatDate, formatDuration, formatTime, relativeDayLabel, studioNow } from "@/lib/booking";
import { getPrisma } from "@/lib/prisma/db";
import { getSiteContent } from "@/lib/site-content";
import { shortReference } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Booking — Studio Control Center",
  robots: { index: false, follow: false },
};

const isoDate = (value: Date) => value.toISOString().slice(0, 10);

const lahoreDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi",
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const STATUS: Record<string, { label: string; tone: StatusTone }> = {
  pending_review: { label: "Waiting for your answer", tone: "attention" },
  confirmed: { label: "Confirmed", tone: "positive" },
  declined: { label: "Declined", tone: "neutral" },
};

/**
 * One booking: who, when, and the next step as a big button.
 *
 * The clash check stays authoritative on the server (`setAppointmentStatus`
 * and the confirmed-slot unique index); here it explains the clash and
 * disables Confirm.
 */
export default async function AdminBookingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("/admin/appointments");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const prisma = getPrisma();
  const [request, { booking }, bookingUrl] = await Promise.all([
    prisma.appointment_requests.findUnique({ where: { id } }),
    getSiteContent(),
    bookingPageUrl(),
  ]);
  if (!request) notFound();

  const date = isoDate(request.preferred_date);
  const time = request.preferred_time;
  const { date: today } = studioNow();

  const sameSlot = await prisma.appointment_requests.findMany({
    where: { status: "confirmed", preferred_date: request.preferred_date, preferred_time: time },
    select: { id: true, preferred_date: true, preferred_time: true, status: true, name: true },
  });
  const conflicts = findSlotConflicts(
    sameSlot.map((row) => ({ ...row, preferred_date: isoDate(row.preferred_date) })),
    { id, preferred_date: date, preferred_time: time },
  );
  const clash = request.status !== "confirmed" && conflicts.length > 0 ? conflicts[0] : null;
  const clashText = clash ? `${clash.name} is already confirmed for this time.` : undefined;

  const reference = shortReference(request.id);
  const messages = bookingMessages({
    name: request.name,
    date,
    time,
    location: booking.location,
    reference,
    slotMinutes: booking.slotMinutes,
    bookingUrl,
  });
  const suggested = suggestedBookingMessage(request.status, date === addDays(today, 1));
  const status = STATUS[request.status] ?? { label: request.status, tone: "neutral" as const };
  const dayLabel = relativeDayLabel(date, today);
  const prefix = ["Today", "Tomorrow", "Yesterday"].includes(dayLabel) ? `${dayLabel}, ` : "";
  const when = `${prefix}${formatDate(date, { withYear: date.slice(0, 4) !== today.slice(0, 4) })} at ${formatTime(time)}`;

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <AdminPageHeader
        back={{ href: "/admin/appointments", label: "← All bookings" }}
        title={request.name}
        description={`${when} · about ${formatDuration(booking.slotMinutes)}`}
        count={`Ref ${reference} · requested ${lahoreDay.format(request.created_at)}`}
        actions={
          <>
            <a href={telHref(request.phone)} className={adminButtonClass("secondary")}>
              <Phone className="size-4" aria-hidden="true" />
              Call
            </a>
            <WhatsAppLinkButton phone={request.phone} size="md" />
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
        {request.status === "pending_review" && date < today && (
          <StatusPill tone="attention">The requested day has passed</StatusPill>
        )}
        {request.status_updated_at && (
          <span className="text-[13px] text-muted-foreground">
            Last changed {lahoreDay.format(request.status_updated_at)}
          </span>
        )}
      </div>

      {clash && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/30"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <div className="flex flex-col gap-1.5 text-[13px] leading-relaxed text-amber-900 dark:text-amber-300">
            <p className="font-medium">
              {formatDate(date)} at {formatTime(time)} is already booked by {clash.name}.
            </p>
            <p>
              Two people can&apos;t be confirmed for the same time. Decline this request (and offer another time
              on WhatsApp), or cancel the other booking first.
            </p>
            <Link href={`/admin/appointments/${clash.id}`} className="w-fit font-medium underline underline-offset-2">
              See {clash.name}&apos;s booking
            </Link>
          </div>
        </div>
      )}

      <AdminSection title="Your answer">
        <BookingStatusButtons id={request.id} status={request.status} layout="large" confirmBlocked={clashText} />
      </AdminSection>

      <AdminSection
        title="Message them on WhatsApp"
        description="Pick a message, check it, then open WhatsApp — it's typed in for you."
        divided
      >
        <BookingMessagePicker key={request.status} phone={request.phone} messages={messages} suggested={suggested} />
      </AdminSection>

      <AdminSection title="Details" divided>
        <AdminFieldList
          fields={[
            { label: "Appointment", value: serviceName(request.service_type) },
            { label: "Day and time", value: `${formatDate(date, { withYear: true })} at ${formatTime(time)}` },
            { label: "Phone / WhatsApp", value: <a href={telHref(request.phone)} className="text-accent">{request.phone}</a> },
            {
              label: "Email",
              value: request.email ? <a href={`mailto:${request.email}`} className="text-accent">{request.email}</a> : null,
            },
            ...(request.alternate_date
              ? [{ label: "Another day that works", value: formatDate(isoDate(request.alternate_date), { withYear: true }) }]
              : []),
            { label: "Design in mind", value: request.set_details, wide: true },
            { label: "Their notes", value: request.notes, wide: true },
          ]}
        />
      </AdminSection>

      <AdminSection title="Private note" description="Only you can see this." divided>
        <BookingNoteForm id={request.id} initial={request.admin_note ?? ""} />
      </AdminSection>
    </div>
  );
}
