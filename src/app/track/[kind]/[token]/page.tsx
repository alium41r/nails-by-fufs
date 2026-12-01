import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CalendarPlus, Clock, CreditCard, MapPin, Truck } from "lucide-react";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import { RememberRequest } from "@/components/track/RememberRequest";
import { TrackTimeline } from "@/components/track/TrackTimeline";
import { formatDate, formatTime } from "@/lib/booking";
import { formatPrice } from "@/lib/currency";
import { getSiteContent } from "@/lib/site-content";
import { whatsAppNumberFor } from "@/lib/site-content-schema";
import {
  TRACK_KIND_LABEL,
  bookingTimeline,
  customTimeline,
  isTrackKind,
  isTrackingToken,
  orderSummaryLine,
  orderTimeline,
  trackPath,
  trackingMessage,
  type Timeline,
} from "@/lib/tracking";
import {
  getTrackedRequest,
  type TrackedBooking,
  type TrackedCustom,
  type TrackedOrder,
} from "@/lib/tracking-server";
import { whatsAppLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Your request — Nails by Fufs",
  robots: { index: false, follow: false },
  // The URL is the customer's private link: never pass it on to another site.
  referrer: "no-referrer",
};

interface TrackPageProps {
  params: Promise<{ kind: string; token: string }>;
}

const STAMP = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function stamp(date: Date): string {
  return STAMP.format(date).replace(/\s?([AP]M)$/i, (_, suffix: string) => ` ${suffix.toLowerCase()}`);
}

function timelineFor(request: TrackedOrder | TrackedCustom | TrackedBooking): Timeline {
  switch (request.kind) {
    case "order":
      return orderTimeline(request.status);
    case "custom":
      return customTimeline(request.status);
    case "booking":
      return bookingTimeline(request.status);
  }
}

function summaryFor(request: TrackedOrder | TrackedCustom | TrackedBooking): string {
  switch (request.kind) {
    case "order":
      return orderSummaryLine(request.totalQuantity, request.totalMinor);
    case "custom":
      return `${request.shape} · ${request.length}`;
    case "booking":
      return `${formatDate(request.date, { short: true })}, ${formatTime(request.time)}`;
  }
}

function Panel({
  icon,
  title,
  children,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("card flex flex-col gap-3 p-5 sm:p-6", className)}>
      <h2 className="flex items-center gap-2 eyebrow text-accent">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium text-foreground">{value}</dd>
    </div>
  );
}

function OrderPanels({ order, paymentInstructions }: { order: TrackedOrder; paymentInstructions: string }) {
  const awaitingPayment = order.status === "confirmed" || order.status === "in_progress";
  const shipped = order.status === "shipped" || order.status === "completed";

  return (
    <>
      {awaitingPayment && (
        <Panel icon={<CreditCard className="size-3.5" aria-hidden="true" />} title="How to pay" className="border-accent/40 bg-accent-subtle/40">
          {paymentInstructions ? (
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">{paymentInstructions}</p>
          ) : (
            <p className="text-sm leading-relaxed text-foreground">Fufs will message you the payment details.</p>
          )}
          <p className="text-xs text-muted-foreground">
            Please add your reference <span className="font-mono font-semibold">{order.reference}</span> to your payment.
          </p>
        </Panel>
      )}

      {shipped && (order.courierName || order.trackingNumber) && (
        <Panel icon={<Truck className="size-3.5" aria-hidden="true" />} title="Delivery">
          <dl className="flex flex-col gap-2">
            {order.courierName && <Detail label="Courier" value={order.courierName} />}
            {order.trackingNumber && (
              <Detail label="Tracking number" value={<span className="select-all font-mono tracking-wide">{order.trackingNumber}</span>} />
            )}
            {order.shippedAt && <Detail label="Sent" value={stamp(order.shippedAt)} />}
          </dl>
        </Panel>
      )}

      <Panel title="Your sets">
        <ul className="flex flex-col divide-y divide-border">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <span className="flex min-w-0 flex-col">
                <span className="font-display text-lg font-light leading-snug text-foreground">{item.name}</span>
                <span className="text-xs text-muted-foreground">
                  Size {item.sizeLabel} · {item.length}
                  {item.quantity > 1 ? ` · ×${item.quantity}` : ""}
                </span>
              </span>
              <span className="shrink-0 text-sm text-foreground">
                {item.lineTotalMinor === null ? "To confirm" : formatPrice(item.lineTotalMinor)}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
          <span className="text-sm text-muted-foreground">Total for your sets</span>
          <span className="text-base font-semibold text-foreground">
            {order.totalMinor === null ? "Fufs will confirm" : formatPrice(order.totalMinor)}
          </span>
        </div>
        {order.city && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3.5" aria-hidden="true" />
            Delivering to {order.city}
          </p>
        )}
      </Panel>
    </>
  );
}

function CustomPanels({ request }: { request: TrackedCustom }) {
  return (
    <Panel title="Your idea">
      {request.idea && <p className="text-sm leading-relaxed text-foreground">“{request.idea}”</p>}
      <dl className="flex flex-col gap-2 border-t border-border pt-3">
        <Detail label="Shape" value={request.shape} />
        <Detail label="Length" value={request.length} />
        {request.size && <Detail label="Size" value={request.size} />}
        {request.eventDate && <Detail label="Needed for" value={request.eventDate} />}
      </dl>
    </Panel>
  );
}

function BookingPanels({
  booking,
  location,
  calendarHref,
}: {
  booking: TrackedBooking;
  location: string;
  calendarHref: string | null;
}) {
  return (
    <Panel icon={<Clock className="size-3.5" aria-hidden="true" />} title="Your appointment">
      <p className="font-display text-2xl font-light leading-snug text-foreground">
        {formatDate(booking.date, { withYear: true })}
        <span className="block text-lg text-muted-foreground">{formatTime(booking.time)}</span>
      </p>
      <dl className="flex flex-col gap-2 border-t border-border pt-3">
        <Detail label="For" value={booking.service} />
        {location && <Detail label="Where" value={location} />}
      </dl>
      {calendarHref && (
        <a
          href={calendarHref}
          download={`nails-by-fufs-${booking.reference}.ics`}
          className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium text-foreground underline-offset-4 hover:text-accent hover:underline"
        >
          <CalendarPlus className="size-4 text-accent" aria-hidden="true" />
          Add to calendar
        </a>
      )}
    </Panel>
  );
}

export default async function TrackRequestPage({ params }: TrackPageProps) {
  const { kind, token } = await params;
  if (!isTrackKind(kind) || !isTrackingToken(token)) notFound();

  // Always read the live status: never prerender or cache this page.
  await connection();
  const [request, content] = await Promise.all([getTrackedRequest(kind, token), getSiteContent()]);
  if (!request) notFound();

  const timeline = timelineFor(request);
  const chat = whatsAppLink(whatsAppNumberFor(content.contact), trackingMessage(kind, request.reference));
  const calendarHref =
    request.kind === "booking" && request.status !== "declined" ? `${trackPath(kind, token)}/calendar` : null;

  return (
    <Shell>
      <RememberRequest
        kind={kind}
        token={token.toLowerCase()}
        reference={request.reference}
        summary={summaryFor(request)}
        createdAt={request.createdAt.toISOString()}
      />
      <div className="bg-background py-10 sm:py-14">
        <Container size="narrow">
          <div className="flex animate-rise flex-col gap-6">
            <header className="flex flex-col gap-2">
              <span className="eyebrow text-accent">
                {TRACK_KIND_LABEL[kind]} <span className="font-mono">{request.reference}</span>
              </span>
              <h1 className="font-display text-4xl font-light tracking-tight text-balance text-foreground sm:text-5xl">
                {timeline.title}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Hi {request.firstName} — {timeline.detail.charAt(0).toLowerCase() + timeline.detail.slice(1)}
              </p>
            </header>

            <section aria-label="Progress" className="card shadow-soft flex flex-col gap-5 p-5 sm:p-8">
              <TrackTimeline steps={timeline.steps} />
              <p className="border-t border-border pt-4 text-xs text-muted-foreground">
                Last updated {stamp(request.updatedAt)} · Sent {stamp(request.createdAt)}
              </p>
            </section>

            {request.kind === "order" && (
              <OrderPanels order={request} paymentInstructions={content.payment.instructions.trim()} />
            )}
            {request.kind === "custom" && <CustomPanels request={request} />}
            {request.kind === "booking" && (
              <BookingPanels booking={request} location={content.booking.location} calendarHref={calendarHref} />
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              {chat && (
                <Button href={chat} variant="accent" size="lg" className="flex-1" leftIcon={<WhatsAppIcon className="size-4" />}>
                  Message Fufs on WhatsApp
                </Button>
              )}
              <Button href="/track" variant="outline" size="lg" className="flex-1">
                All my requests
              </Button>
            </div>
            <p className="text-center text-xs leading-relaxed text-muted-foreground">
              Keep this page&apos;s link private — anyone with it can see this {kind === "booking" ? "booking" : "request"}.{" "}
              <Link href="/contact" className="underline underline-offset-4 hover:text-accent">
                Other ways to reach the studio
              </Link>
            </p>
          </div>
        </Container>
      </div>
    </Shell>
  );
}
