"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import { CalendarHeart, Package, Palette, X } from "lucide-react";
import { forgetRequest, trackingPath, useMyRequests, type RequestKind } from "@/lib/my-requests";

const KIND: Record<RequestKind, { label: string; Icon: typeof Package }> = {
  order: { label: "Order", Icon: Package },
  custom: { label: "Custom set", Icon: Palette },
  booking: { label: "Appointment", Icon: CalendarHeart },
};

const noopSubscribe = () => () => {};

function sentOn(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

/** "Your requests on this device" — read from this browser only. */
export function MyRequestsList() {
  const requests = useMyRequests();
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  if (!hydrated) {
    return (
      <div className="skeleton-in flex flex-col gap-3" aria-hidden="true">
        {[0, 1].map((row) => (
          <div key={row} className="skeleton h-[68px] rounded-2xl" />
        ))}
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border px-5 py-6 text-sm leading-relaxed text-muted-foreground">
        Nothing yet on this device. Orders, custom requests and bookings you send from this phone or computer will
        appear here — or find one below with your reference.
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {requests.map((request) => {
        const { label, Icon } = KIND[request.kind];
        return (
          <li key={request.token} className="relative">
            <Link
              href={trackingPath(request.kind, request.token)}
              className="card flex min-h-16 items-center gap-4 py-3 pl-4 pr-14 transition-[border-color,box-shadow] hover:border-accent/60 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-subtle text-accent">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-semibold text-foreground">
                  {label} <span className="font-mono tracking-wider">{request.reference}</span>
                </span>
                <span className="truncate text-sm text-muted-foreground">
                  {[request.summary, sentOn(request.createdAt)].filter(Boolean).join(" · ")}
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => forgetRequest(request.token)}
              aria-label={`Remove ${label.toLowerCase()} ${request.reference} from this device`}
              className="absolute right-1.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-muted-foreground opacity-70 transition hover:bg-surface-subtle hover:text-foreground hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
