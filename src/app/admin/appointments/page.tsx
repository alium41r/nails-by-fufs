import type { Metadata } from "next";
import Link from "next/link";
import { Clock } from "lucide-react";

import { BookingRow, type BookingRowData } from "@/components/admin/booking/BookingRow";
import { bookingPageUrl } from "@/components/admin/booking/server";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminSegmentedNav,
  StatusPill,
} from "@/components/admin/ui/primitives";
import { adminButtonClass } from "@/components/admin/ui/controls";
import { requireAdmin } from "@/lib/admin/auth";
import { bookingMessage, type BookingMessageInput } from "@/lib/admin/booking-messages";
import { addDays, formatDate, relativeDayLabel, slotKey, studioNow } from "@/lib/booking";
import { getPrisma } from "@/lib/prisma/db";
import { getSiteContent } from "@/lib/site-content";
import { shortReference } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bookings — Studio Control Center",
  robots: { index: false, follow: false },
};

const VIEWS = ["requests", "upcoming", "past", "declined"] as const;
type View = (typeof VIEWS)[number];

const VIEW_LABELS: Record<View, string> = {
  requests: "Requests",
  upcoming: "Upcoming",
  past: "Past",
  declined: "Declined",
};

/** Older links used `?status=`; map them onto the new views. */
function readView(view: unknown, status: unknown): View {
  if (typeof view === "string" && (VIEWS as readonly string[]).includes(view)) return view as View;
  if (status === "confirmed") return "upcoming";
  if (status === "declined") return "declined";
  return "requests";
}

const HISTORY_LIMIT = 100;

const isoDate = (value: Date) => value.toISOString().slice(0, 10);
const dateColumn = (date: string) => new Date(`${date}T00:00:00.000Z`);

const ROW_SELECT = {
  id: true,
  name: true,
  phone: true,
  service_type: true,
  preferred_date: true,
  preferred_time: true,
  status: true,
} as const;

function toRow(row: {
  id: string;
  name: string;
  phone: string;
  service_type: string;
  preferred_date: Date;
  preferred_time: string;
  status: string;
}): BookingRowData {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    serviceType: row.service_type,
    date: isoDate(row.preferred_date),
    time: row.preferred_time,
    status: row.status,
  };
}

/**
 * Bookings — the studio diary.
 *
 * Four views of the same table: requests waiting for an answer (soonest
 * first), who is coming in (grouped by day), and the history. Every row has
 * its next step as a button and a WhatsApp reply already written.
 */
export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; status?: string }>;
}) {
  await requireAdmin("/admin/appointments");
  const params = await searchParams;
  const view = readView(params.view, params.status);
  const { date: today } = studioNow();
  const todayColumn = dateColumn(today);
  const prisma = getPrisma();

  const [{ booking }, bookingUrl, counts, rows] = await Promise.all([
    getSiteContent(),
    bookingPageUrl(),
    Promise.all([
      prisma.appointment_requests.count({ where: { status: "pending_review" } }),
      prisma.appointment_requests.count({ where: { status: "confirmed", preferred_date: { gte: todayColumn } } }),
    ]),
    (async () => {
      switch (view) {
        case "requests":
          return prisma.appointment_requests.findMany({
            where: { status: "pending_review" },
            orderBy: [{ preferred_date: "asc" }, { preferred_time: "asc" }, { created_at: "asc" }],
            select: ROW_SELECT,
          });
        case "upcoming":
          return prisma.appointment_requests.findMany({
            where: { status: "confirmed", preferred_date: { gte: todayColumn } },
            orderBy: [{ preferred_date: "asc" }, { preferred_time: "asc" }],
            select: ROW_SELECT,
          });
        case "past":
          return prisma.appointment_requests.findMany({
            where: { status: "confirmed", preferred_date: { lt: todayColumn } },
            orderBy: [{ preferred_date: "desc" }, { preferred_time: "desc" }],
            take: HISTORY_LIMIT,
            select: ROW_SELECT,
          });
        case "declined":
          return prisma.appointment_requests.findMany({
            where: { status: "declined" },
            orderBy: [{ preferred_date: "desc" }, { preferred_time: "desc" }],
            take: HISTORY_LIMIT,
            select: ROW_SELECT,
          });
      }
    })(),
  ]);
  const [requestCount, upcomingCount] = counts;
  const items = rows.map(toRow);

  const messageInput = (row: BookingRowData): BookingMessageInput => ({
    name: row.name,
    date: row.date,
    time: row.time,
    location: booking.location,
    reference: shortReference(row.id),
    slotMinutes: booking.slotMinutes,
    bookingUrl,
  });

  // Clashes: a request for a time someone is already confirmed in, or two
  // requests asking for the same time.
  const clashes = new Map<string, { text: string; blocksConfirm: boolean }>();
  if (view === "requests" && items.length > 0) {
    const dates = [...new Set(items.map((row) => row.date))].map(dateColumn);
    const confirmed = await prisma.appointment_requests.findMany({
      where: { status: "confirmed", preferred_date: { in: dates } },
      select: { name: true, preferred_date: true, preferred_time: true },
    });
    const holder = new Map(
      confirmed.map((row) => [slotKey(isoDate(row.preferred_date), row.preferred_time), row.name]),
    );
    const wanted = new Map<string, number>();
    for (const row of items) {
      const key = slotKey(row.date, row.time);
      wanted.set(key, (wanted.get(key) ?? 0) + 1);
    }
    for (const row of items) {
      const key = slotKey(row.date, row.time);
      const name = holder.get(key);
      if (name) {
        clashes.set(row.id, { text: `${name} is already confirmed at this time.`, blocksConfirm: true });
      } else if ((wanted.get(key) ?? 0) > 1) {
        clashes.set(row.id, {
          text: `${(wanted.get(key) ?? 0) - 1} other request${(wanted.get(key) ?? 0) > 2 ? "s want" : " wants"} this time too — only one can be confirmed.`,
          blocksConfirm: false,
        });
      }
    }
  }

  const tomorrow = addDays(today, 1);
  const messageFor = (row: BookingRowData): string | undefined => {
    if (view === "requests") return bookingMessage("received", messageInput(row));
    if (view === "upcoming") {
      return bookingMessage(row.date === tomorrow ? "reminder" : "confirmed", messageInput(row));
    }
    if (view === "declined") return bookingMessage("declined", messageInput(row));
    return undefined;
  };

  const navItems = VIEWS.map((value) => ({
    label: VIEW_LABELS[value],
    href: value === "requests" ? "/admin/appointments" : `/admin/appointments?view=${value}`,
    active: value === view,
    count: value === "requests" ? requestCount : value === "upcoming" ? upcomingCount : undefined,
  }));

  // Upcoming is grouped by day under "Today", "Tomorrow", "Friday 4 December".
  const groups: { date: string; rows: BookingRowData[] }[] = [];
  if (view === "upcoming") {
    for (const row of items) {
      const last = groups[groups.length - 1];
      if (last && last.date === row.date) last.rows.push(row);
      else groups.push({ date: row.date, rows: [row] });
    }
  }

  const summary =
    requestCount > 0
      ? `${requestCount} ${requestCount === 1 ? "request needs" : "requests need"} an answer · ${upcomingCount} coming up`
      : `No requests waiting · ${upcomingCount} coming up`;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Bookings"
        description="Answer new requests, and see who's coming in."
        count={summary}
        actions={
          <Link href="/admin/appointments/availability" className={adminButtonClass("secondary")}>
            <Clock className="size-4" aria-hidden="true" />
            Opening hours
          </Link>
        }
      />

      {!booking.enabled && (
        <p className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-[13px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
          <StatusPill tone="attention">Paused</StatusPill>
          Online booking is switched off, so customers can&apos;t request new times.
          <Link href="/admin/appointments/availability" className="font-medium underline underline-offset-2">
            Turn it back on
          </Link>
        </p>
      )}

      <AdminSegmentedNav items={navItems} />

      {items.length === 0 ? (
        <AdminEmptyState
          title={EMPTY[view].title}
          description={EMPTY[view].description}
        />
      ) : view === "upcoming" ? (
        <div className="flex flex-col gap-7">
          {groups.map((group) => (
            <section key={group.date} aria-labelledby={`day-${group.date}`} className="flex flex-col gap-2.5">
              <h2 id={`day-${group.date}`} className="flex items-baseline gap-2 text-base font-semibold text-foreground">
                {relativeDayLabel(group.date, today)}
                {group.date <= tomorrow && (
                  <span className="text-[13px] font-normal text-muted-foreground">
                    {formatDate(group.date)}
                  </span>
                )}
                <span className="text-[13px] font-normal text-muted-foreground">
                  · {group.rows.length} {group.rows.length === 1 ? "booking" : "bookings"}
                </span>
              </h2>
              <ul className="flex flex-col gap-2">
                {group.rows.map((row) => (
                  <BookingRow key={row.id} row={row} showDate={false} whatsappMessage={messageFor(row)} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((row) => (
            <BookingRow
              key={row.id}
              row={row}
              showDate
              whatsappMessage={messageFor(row)}
              clash={clashes.get(row.id)}
              datePassed={view === "requests" && row.date < today}
            />
          ))}
        </ul>
      )}

      {(view === "past" || view === "declined") && items.length === HISTORY_LIMIT && (
        <p className="text-[13px] text-muted-foreground">Showing the {HISTORY_LIMIT} most recent.</p>
      )}
    </div>
  );
}

const EMPTY: Record<View, { title: string; description: string }> = {
  requests: {
    title: "No requests waiting",
    description: "New booking requests from the website appear here, soonest first.",
  },
  upcoming: {
    title: "Nothing booked yet",
    description: "Confirmed appointments from today onwards appear here, day by day.",
  },
  past: { title: "No past appointments", description: "Confirmed appointments move here once their day has passed." },
  declined: { title: "Nothing declined", description: "Requests you decline are kept here in case you need them." },
};
