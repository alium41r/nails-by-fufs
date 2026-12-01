import React from "react";
import Link from "next/link";
import { Phone, TriangleAlert } from "lucide-react";

import { StatusPill } from "@/components/admin/ui/primitives";
import { serviceName } from "@/data/appointment";
import { formatDate, formatTime } from "@/lib/booking";
import { BookingStatusButtons } from "./BookingStatusButtons";
import { WhatsAppLinkButton } from "./BookingWhatsApp";

export interface BookingRowData {
  id: string;
  name: string;
  phone: string;
  serviceType: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:mm" */
  time: string;
  status: string;
}

/** A dialable `tel:` href from a typed number. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^+\d]/g, "")}`;
}

/**
 * One booking on the agenda: when, who, what — and the one-tap actions.
 *
 * `showDate` is off inside a day group (the header already says the day).
 */
export function BookingRow({
  row,
  showDate,
  whatsappMessage,
  clash,
  datePassed = false,
}: {
  row: BookingRowData;
  showDate: boolean;
  whatsappMessage?: string;
  /** A plain-language clash warning, when this request wants a taken time. */
  clash?: { text: string; blocksConfirm: boolean };
  datePassed?: boolean;
}) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border/70 bg-surface p-4 sm:flex-row sm:items-center sm:gap-5">
      <div className="flex items-baseline gap-2 sm:w-28 sm:shrink-0 sm:flex-col sm:gap-0.5">
        <span className="text-lg font-semibold tabular-nums text-foreground">{formatTime(row.time)}</span>
        {showDate && (
          <span className="text-[13px] text-muted-foreground">{formatDate(row.date, { short: true })}</span>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/appointments/${row.id}`}
            className="truncate text-[15px] font-medium text-foreground underline-offset-2 hover:text-accent hover:underline"
          >
            {row.name}
          </Link>
          {datePassed && <StatusPill tone="attention">Date has passed</StatusPill>}
        </div>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
          <span>{serviceName(row.serviceType, "shortName")}</span>
          <span aria-hidden="true">·</span>
          <a href={telHref(row.phone)} className="inline-flex items-center gap-1 hover:text-foreground">
            <Phone className="size-3" aria-hidden="true" />
            {row.phone}
          </a>
        </p>
        {clash && (
          <p className="mt-1 flex items-start gap-1.5 text-[13px] leading-snug text-amber-800 dark:text-amber-400">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {clash.text}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-start gap-2 sm:justify-end">
        <BookingStatusButtons
          id={row.id}
          status={row.status}
          confirmBlocked={clash?.blocksConfirm ? clash.text : undefined}
        />
        <WhatsAppLinkButton phone={row.phone} message={whatsappMessage} />
      </div>
    </li>
  );
}
