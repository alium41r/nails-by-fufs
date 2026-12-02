import Link from "next/link";
import type { Metadata } from "next";
import { Camera, CircleCheck, Mail, PackagePlus, Tag } from "lucide-react";

import {
  decideAppointmentAction,
  moveOrderAction,
  setCustomOrderStatusAction,
} from "@/app/admin/order-actions";
import { MessageMenu, WhatsAppButton } from "@/components/admin/orders/MessageMenu";
import { QuickAction } from "@/components/admin/orders/QuickAction";
import { orderStatusLabel, orderStatusTone } from "@/components/admin/orders/status";
import { customTrackingUrl, orderTrackingUrl, siteOrigin } from "@/components/admin/orders/site-origin";
import { CaughtUp, TodayCard, TodaySection } from "@/components/admin/today/TodayCard";
import { adminButtonClass } from "@/components/admin/ui/controls";
import { StatusPill } from "@/components/admin/ui/primitives";
import { AVAILABLE_LENGTHS, AVAILABLE_SHAPES } from "@/data/custom-order";
import { serviceName } from "@/data/appointment";
import { requireAdmin } from "@/lib/admin/auth";
import { daysUntil, greeting, monthName, relativeDay, startOfLahoreMonth, timeAgo } from "@/lib/admin/human-time";
import { extractWhatsAppFromNotes, parseNeededBy } from "@/lib/admin/lifecycle";
import {
  CUSTOM_TEMPLATES,
  bookingMessage,
  customMessage,
  emailLink,
  orderMessage,
} from "@/lib/admin/message-templates";
import { addDays, formatDate, formatTime, studioNow } from "@/lib/booking";
import { formatPrice } from "@/lib/currency";
import {
  ACTIVE_ORDER_STATUSES,
  EARNED_ORDER_STATUSES,
  NEW_ORDER_STATUSES,
  ORDER_PRIMARY_ACTION,
  isOrderStatus,
} from "@/lib/order-status";
import { getPrisma } from "@/lib/prisma/db";
import { getSiteContent } from "@/lib/site-content";
import { shortReference } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Today | Studio",
  robots: { index: false, follow: false },
};

const isoDate = (value: Date) => value.toISOString().slice(0, 10);
const shapeName = (id: string) => AVAILABLE_SHAPES.find((shape) => shape.id === id)?.name ?? id;
const lengthName = (id: string) => AVAILABLE_LENGTHS.find((length) => length.id === id)?.name ?? id;

function itemsSummary(items: { product_name: string; quantity: number }[]): string {
  if (items.length === 0) return "No sets";
  const [first, ...rest] = items;
  const firstLabel = `${first.quantity > 1 ? `${first.quantity} × ` : ""}${first.product_name}`;
  const more = rest.reduce((sum, item) => sum + item.quantity, 0);
  return more > 0 ? `${firstLabel} + ${more} more` : firstLabel;
}

/** "Needed in 3 days" for anything due within a fortnight. */
function neededSoon(eventDate: string | null, today: string): string | null {
  const date = parseNeededBy(eventDate);
  if (!date) return null;
  const days = daysUntil(date, today);
  if (days < 0) return "Needed-by date has passed";
  if (days === 0) return "Needed today";
  if (days === 1) return "Needed tomorrow";
  return days <= 14 ? `Needed in ${days} days` : null;
}

export default async function AdminTodayPage() {
  await requireAdmin();
  const prisma = getPrisma();
  const now = new Date();
  const today = studioNow(now).date;
  const todayDate = new Date(`${today}T00:00:00Z`);
  const weekEnd = new Date(`${addDays(today, 7)}T00:00:00Z`);
  const monthStart = startOfLahoreMonth(now);

  const orderSelect = {
    id: true,
    revision: true,
    status: true,
    created_at: true,
    status_updated_at: true,
    customer_name: true,
    customer_phone: true,
    customer_email: true,
    shipping_city: true,
    total_minor: true,
    subtotal_minor: true,
    order_token: true,
    courier_name: true,
    tracking_number: true,
    order_items: { select: { product_name: true, quantity: true } },
  } as const;

  const [
    content,
    origin,
    newOrders,
    newCustom,
    newBookings,
    todaysBookings,
    upcomingBookings,
    makingOrders,
    acceptedCustom,
    monthOrders,
    products,
    photoRows,
  ] = await Promise.all([
    getSiteContent(),
    siteOrigin(),
    prisma.orders.findMany({
      where: { status: { in: [...NEW_ORDER_STATUSES] } },
      orderBy: [{ created_at: "asc" }, { id: "asc" }],
      take: 20,
      select: orderSelect,
    }),
    prisma.custom_order_requests.findMany({
      where: { status: "pending_review" },
      orderBy: [{ created_at: "asc" }, { id: "asc" }],
      take: 20,
      select: {
        id: true,
        status: true,
        name: true,
        email: true,
        instagram: true,
        shape: true,
        length: true,
        event_date: true,
        additional_notes: true,
        submission_token: true,
        created_at: true,
        _count: { select: { custom_order_attachments: true } },
      },
    }),
    prisma.appointment_requests.findMany({
      where: { status: "pending_review" },
      orderBy: [{ preferred_date: "asc" }, { preferred_time: "asc" }, { created_at: "asc" }],
      take: 20,
      select: { id: true, status: true, name: true, phone: true, service_type: true, preferred_date: true, preferred_time: true, created_at: true, request_token: true },
    }),
    prisma.appointment_requests.findMany({
      where: { status: "confirmed", preferred_date: todayDate },
      orderBy: [{ preferred_time: "asc" }],
      select: { id: true, name: true, phone: true, service_type: true, preferred_date: true, preferred_time: true },
    }),
    prisma.appointment_requests.findMany({
      where: { status: "confirmed", preferred_date: { gt: todayDate, lte: weekEnd } },
      orderBy: [{ preferred_date: "asc" }, { preferred_time: "asc" }],
      take: 12,
      select: { id: true, name: true, phone: true, service_type: true, preferred_date: true, preferred_time: true },
    }),
    prisma.orders.findMany({
      where: { status: { in: [...ACTIVE_ORDER_STATUSES] } },
      orderBy: [{ created_at: "asc" }, { id: "asc" }],
      take: 30,
      select: orderSelect,
    }),
    prisma.custom_order_requests.findMany({
      where: { status: "accepted" },
      orderBy: [{ created_at: "asc" }],
      take: 20,
      select: { id: true, name: true, shape: true, length: true, event_date: true, created_at: true },
    }),
    prisma.orders.findMany({
      where: { created_at: { gte: monthStart } },
      select: {
        status: true,
        sold_price_minor: true,
        total_minor: true,
        subtotal_minor: true,
        order_items: { select: { product_name: true, quantity: true } },
      },
    }),
    prisma.products.findMany({
      where: { archived_at: null, is_active: true },
      select: { id: true, price_minor: true, collections: { select: { is_active: true, archived_at: true } } },
    }),
    prisma.product_images.groupBy({ by: ["product_id"] }),
  ]);

  const signature = content.identity.shortName || "Fufs";
  const ownerName = content.identity.shortName || "Fufs";
  const location = content.booking?.location || content.contact.addressLines.join(", ") || null;
  const waiting = newOrders.length + newCustom.length + newBookings.length;

  /* ----------------------------------------------------- this month */
  const earned = monthOrders.filter((order) => (EARNED_ORDER_STATUSES as readonly string[]).includes(order.status));
  const placed = monthOrders.filter((order) => order.status !== "cancelled").length;
  const setsSold = earned.reduce((sum, order) => sum + order.order_items.reduce((n, item) => n + item.quantity, 0), 0);
  const money = earned.reduce((sum, order) => sum + (order.sold_price_minor ?? order.total_minor ?? order.subtotal_minor), 0);
  const bySet = new Map<string, number>();
  for (const order of earned) {
    for (const item of order.order_items) bySet.set(item.product_name, (bySet.get(item.product_name) ?? 0) + item.quantity);
  }
  const best = [...bySet.entries()].sort((a, b) => b[1] - a[1])[0];

  /* ----------------------------------------------------- shop checks */
  const withPhoto = new Set(photoRows.map((row) => row.product_id));
  const live = products.filter(({ collections }) => collections?.is_active && !collections.archived_at);
  const shopChecks = [
    { label: "need a photo", count: live.filter((row) => !withPhoto.has(row.id)).length, href: "/admin/catalogue?filter=attention", icon: Camera },
    { label: "need a price", count: live.filter((row) => row.price_minor === null).length, href: "/admin/catalogue?filter=attention", icon: Tag },
  ].filter(({ count }) => count > 0);

  const bookingWhen = (date: Date, time: string) => `${formatDate(isoDate(date))} at ${formatTime(time)}`;

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-8">
      <header className="grid gap-1.5">
        <p className="text-sm font-medium text-accent">{formatDate(today)}</p>
        <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
          {greeting(now)}, {ownerName}
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          {waiting === 0
            ? "Nothing is waiting for a reply."
            : `${waiting} ${waiting === 1 ? "person is" : "people are"} waiting to hear from you.`}
          {todaysBookings.length > 0 && ` ${todaysBookings.length} ${todaysBookings.length === 1 ? "appointment" : "appointments"} today.`}
        </p>
      </header>

      {/* (a) Needs your reply */}
      <TodaySection title="Needs your reply" description={waiting ? "Oldest first. Message them, then tap a button." : undefined}>
        {waiting === 0 ? (
          <CaughtUp title="All caught up ✨" detail="New orders, custom requests and bookings will show up here." />
        ) : (
          <ul className="grid gap-3">
            {newOrders.map((order) => {
              const total = order.total_minor ?? (order.subtotal_minor > 0 ? order.subtotal_minor : null);
              const text = orderMessage("confirmed", {
                customerName: order.customer_name,
                reference: shortReference(order.id),
                total: total === null ? null : formatPrice(total),
                paymentInstructions: content.payment.instructions,
                courier: null,
                trackingNumber: null,
                trackingUrl: orderTrackingUrl(origin, order.order_token),
                signature,
              });
              return (
                <TodayCard
                  key={order.id}
                  href={`/admin/orders/${order.id}`}
                  kind="New order"
                  meta={timeAgo(order.created_at, now)}
                  title={order.customer_name || "Customer"}
                  detail={[itemsSummary(order.order_items), total === null ? "price to confirm" : formatPrice(total), order.shipping_city].filter(Boolean).join(" · ")}
                  actions={
                    <>
                      <WhatsAppButton text={text} phone={order.customer_phone} size="sm" />
                      <QuickAction
                        action={moveOrderAction}
                        fields={{ id: order.id, version: order.revision, to: "confirmed" }}
                        label="Confirm"
                        variant="accent"
                        size="sm"
                      />
                      <QuickAction
                        action={moveOrderAction}
                        fields={{ id: order.id, version: order.revision, to: "cancelled" }}
                        label="Decline"
                        variant="ghost"
                        size="sm"
                        confirm={`Decline and cancel ${order.customer_name || "this customer"}'s order?`}
                      />
                    </>
                  }
                />
              );
            })}

            {newCustom.map((request) => {
              const context = { customerName: request.name, neededBy: request.event_date, signature, trackingUrl: customTrackingUrl(origin, request.submission_token) };
              const templates = CUSTOM_TEMPLATES.map((template) => ({ ...template, text: customMessage(template.id, context) }));
              const phone = extractWhatsAppFromNotes(request.additional_notes);
              const reply = templates[0].text;
              const mail = emailLink(request.email, "Your custom set request", reply);
              return (
                <TodayCard
                  key={request.id}
                  href={`/admin/custom-orders/${request.id}`}
                  kind="Custom set"
                  meta={timeAgo(request.created_at, now)}
                  title={request.name}
                  detail={[
                    `${shapeName(request.shape)}, ${lengthName(request.length).toLowerCase()}`,
                    request.event_date ? `needed by ${request.event_date}` : null,
                    request._count.custom_order_attachments ? `${request._count.custom_order_attachments} photo${request._count.custom_order_attachments === 1 ? "" : "s"}` : null,
                  ].filter(Boolean).join(" · ")}
                  highlight={neededSoon(request.event_date, today)}
                  actions={
                    <>
                      {phone ? (
                        <WhatsAppButton text={reply} phone={phone} size="sm" />
                      ) : mail ? (
                        <a href={mail} className={adminButtonClass("secondary", "sm")}><Mail className="size-4" aria-hidden="true" /> Email</a>
                      ) : null}
                      <MessageMenu templates={templates} channels={{ phone, email: request.email, emailSubject: "Your custom set request", instagram: request.instagram }} label="Reply" size="sm" />
                      <QuickAction action={setCustomOrderStatusAction} fields={{ id: request.id, expected_status: request.status, status: "accepted" }} label="Accept" variant="accent" size="sm" />
                      <QuickAction action={setCustomOrderStatusAction} fields={{ id: request.id, expected_status: request.status, status: "in_review" }} label="Reviewing" size="sm" />
                      <QuickAction action={setCustomOrderStatusAction} fields={{ id: request.id, expected_status: request.status, status: "declined" }} label="Decline" variant="ghost" size="sm" confirm={`Decline ${request.name}'s custom request?`} />
                    </>
                  }
                />
              );
            })}

            {newBookings.map((booking) => {
              const date = isoDate(booking.preferred_date);
              const when = bookingWhen(booking.preferred_date, booking.preferred_time);
              const text = bookingMessage("confirmed", { customerName: booking.name, when, location, signature });
              const past = date < today;
              return (
                <TodayCard
                  key={booking.id}
                  href={`/admin/appointments/${booking.id}`}
                  kind="Booking request"
                  meta={timeAgo(booking.created_at, now)}
                  title={booking.name}
                  detail={`${relativeDay(date, today)} at ${formatTime(booking.preferred_time)} · ${serviceName(booking.service_type, "shortName")}`}
                  highlight={past ? "This date has passed" : null}
                  actions={
                    <>
                      <WhatsAppButton text={text} phone={booking.phone} size="sm" />
                      {!past && (
                        <QuickAction action={decideAppointmentAction} fields={{ id: booking.id, expected_status: booking.status, status: "confirmed" }} label="Confirm" variant="accent" size="sm" />
                      )}
                      <QuickAction
                        action={decideAppointmentAction}
                        fields={{ id: booking.id, expected_status: booking.status, status: "declined" }}
                        label="Decline"
                        variant="ghost"
                        size="sm"
                        confirm={`Decline ${booking.name}'s booking for ${when}?`}
                      />
                    </>
                  }
                />
              );
            })}
          </ul>
        )}
      </TodaySection>

      {/* (b) Appointments */}
      <TodaySection
        title="Today's appointments"
        action={<Link href="/admin/appointments" className="text-sm font-medium text-accent hover:underline">All bookings</Link>}
      >
        {todaysBookings.length === 0 ? (
          <CaughtUp title="No appointments today" detail={upcomingBookings.length ? undefined : "A free day in the studio."} />
        ) : (
          <ul className="grid gap-2">
            {todaysBookings.map((booking) => (
              <li key={booking.id} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 pl-4">
                <span className="w-16 shrink-0 text-[15px] font-semibold tabular-nums text-accent">{formatTime(booking.preferred_time)}</span>
                <Link href={`/admin/appointments/${booking.id}`} className="grid min-w-0 flex-1 hover:text-accent">
                  <span className="truncate text-[15px] font-semibold">{booking.name}</span>
                  <span className="truncate text-sm text-muted-foreground">{serviceName(booking.service_type, "shortName")}</span>
                </Link>
                <WhatsAppButton
                  text={bookingMessage("reminder", { customerName: booking.name, when: `today at ${formatTime(booking.preferred_time)}`, location, signature })}
                  phone={booking.phone}
                  label="Remind"
                  size="sm"
                />
              </li>
            ))}
          </ul>
        )}

        {upcomingBookings.length > 0 && (
          <div className="grid gap-2">
            <h3 className="text-sm font-semibold text-muted-foreground">Coming up this week</h3>
            <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
              {upcomingBookings.map((booking) => (
                <li key={booking.id}>
                  <Link href={`/admin/appointments/${booking.id}`} className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm hover:text-accent">
                    <span className="w-28 shrink-0 font-medium">{relativeDay(isoDate(booking.preferred_date), today)}</span>
                    <span className="w-16 shrink-0 tabular-nums text-muted-foreground">{formatTime(booking.preferred_time)}</span>
                    <span className="min-w-0 flex-1 truncate">{booking.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </TodaySection>

      {/* (c) Making & sending */}
      <TodaySection
        title="Making & sending"
        description={makingOrders.length || acceptedCustom.length ? "Oldest first, with the next step for each." : undefined}
        action={<Link href="/admin/orders?view=active" className="text-sm font-medium text-accent hover:underline">All active orders</Link>}
      >
        {makingOrders.length === 0 && acceptedCustom.length === 0 ? (
          <CaughtUp title="Nothing on the go" detail="Confirmed orders and accepted custom sets will line up here." />
        ) : (
          <ul className="grid gap-3">
            {makingOrders.map((order) => {
              const status = isOrderStatus(order.status) ? order.status : null;
              const next = status ? ORDER_PRIMARY_ACTION[status] : null;
              return (
                <TodayCard
                  key={order.id}
                  href={`/admin/orders/${order.id}`}
                  title={order.customer_name || "Customer"}
                  meta={<StatusPill tone={orderStatusTone(order.status)}>{orderStatusLabel(order.status)}</StatusPill>}
                  detail={[itemsSummary(order.order_items), order.shipping_city, `ordered ${timeAgo(order.created_at, now)}`].filter(Boolean).join(" · ")}
                  actions={
                    next ? (
                      next.to === "shipped" ? (
                        <Link href={`/admin/orders/${order.id}?ship=1`} className={adminButtonClass("secondary", "sm")}>{next.label}</Link>
                      ) : (
                        <QuickAction action={moveOrderAction} fields={{ id: order.id, version: order.revision, to: next.to }} label={next.label} size="sm" />
                      )
                    ) : null
                  }
                />
              );
            })}
            {acceptedCustom.map((request) => (
              <TodayCard
                key={request.id}
                href={`/admin/custom-orders/${request.id}`}
                kind="Custom set"
                title={request.name}
                detail={[`${shapeName(request.shape)}, ${lengthName(request.length).toLowerCase()}`, request.event_date ? `needed by ${request.event_date}` : null].filter(Boolean).join(" · ")}
                highlight={neededSoon(request.event_date, today)}
              />
            ))}
          </ul>
        )}
      </TodaySection>

      {/* (d) This month */}
      <TodaySection title={`${monthName(now)} so far`}>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Orders placed", value: String(placed) },
            { label: "Sets sold", value: String(setsSold) },
            { label: "Confirmed sales", value: money > 0 ? formatPrice(money).replace(/\.00$/, "") : "PKR 0" },
            { label: "Best seller", value: best ? best[0] : "—", small: true },
          ].map((stat) => (
            <div key={stat.label} className="grid gap-1 rounded-2xl border border-border bg-surface p-4">
              <dt className="text-xs font-medium text-muted-foreground">{stat.label}</dt>
              <dd className={stat.small ? "line-clamp-2 text-sm font-semibold" : "text-xl font-semibold tabular-nums"}>{stat.value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-muted-foreground">
          Sales count shop orders you have confirmed, are making, sent or delivered.{" "}
          <Link href="/admin/sales" className="font-medium text-accent hover:underline">See every sale and the website share</Link>
        </p>
      </TodaySection>

      {/* (e) Shop checks */}
      <TodaySection title="Shop checks">
        {shopChecks.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CircleCheck className="size-5 shrink-0 text-success" aria-hidden="true" />
            Every set in the shop has a photo and a price.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {shopChecks.map(({ label, count, href, icon: Icon }) => (
              <Link key={label} href={href} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-warning/30 bg-warning-subtle px-4 text-sm font-medium text-warning hover:border-warning/60">
                <Icon className="size-4" aria-hidden="true" />
                {count} {count === 1 ? "set" : "sets"} {label}
              </Link>
            ))}
          </div>
        )}
        <Link href="/admin/products/new" className="inline-flex w-fit items-center gap-2 text-sm font-medium text-accent hover:underline">
          <PackagePlus className="size-4" aria-hidden="true" /> Add a new set
        </Link>
      </TodaySection>
    </div>
  );
}
