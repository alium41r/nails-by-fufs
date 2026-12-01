"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";

import { Button } from "@/components/ui/Button";
import { rememberRequest, trackingPath, type RequestKind } from "@/lib/my-requests";
import { whatsAppLink } from "@/lib/whatsapp";

export interface NextStepsProps {
  kind: RequestKind;
  /** The private token the request was stored with. */
  token: string;
  /** Short human reference shown to the customer. */
  reference: string;
  /** One line remembered in "My requests", e.g. "2 sets · PKR 9,000". */
  summary: string;
  title: string;
  /** What happens next, in one or two sentences. */
  message: React.ReactNode;
  /** The studio's WhatsApp number (any format). Omit to hide the button. */
  whatsapp?: string | null;
  /** Prefilled WhatsApp message from the customer to the studio. */
  whatsappMessage?: string;
  /** Extra details (a summary list) rendered under the reference. */
  children?: React.ReactNode;
  secondaryHref?: string;
  secondaryLabel?: string;
}

const TRACK_LABEL: Record<RequestKind, string> = {
  order: "Track my order",
  custom: "Track my request",
  booking: "View my booking",
};

/**
 * The confirmation every form ends on.
 *
 * It does three things so the customer never wonders "now what?": remembers the
 * request on this device (so `/track` lists it), offers a one-tap WhatsApp
 * message with the reference already written, and links to the private
 * tracking page.
 */
export function NextSteps({
  kind,
  token,
  reference,
  summary,
  title,
  message,
  whatsapp,
  whatsappMessage,
  children,
  secondaryHref = "/shop",
  secondaryLabel = "Continue shopping",
}: NextStepsProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    rememberRequest({ kind, token, reference, summary });
    heading.current?.focus();
  }, [kind, token, reference, summary]);

  const chat = whatsapp ? whatsAppLink(whatsapp, whatsappMessage ?? `Hi Fufs! My reference is ${reference}.`) : null;

  return (
    <div className="card shadow-lift mx-auto w-full max-w-xl animate-rise overflow-hidden">
      <div className="flex flex-col items-start gap-5 p-6 sm:p-10">
        <span className="grid size-12 place-items-center rounded-full bg-accent-subtle text-accent">
          <Check className="size-6" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-2">
          <h1
            ref={heading}
            tabIndex={-1}
            className="font-display text-3xl font-light tracking-tight text-foreground focus:outline-none sm:text-4xl"
          >
            {title}
          </h1>
          <div className="text-sm leading-relaxed text-muted-foreground sm:text-base">{message}</div>
        </div>

        <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/60 px-4 py-3">
          <span className="text-sm text-muted-foreground">Your reference</span>
          <span className="font-mono text-sm font-semibold tracking-wider text-foreground">{reference}</span>
        </div>

        {children}

        <div className="flex w-full flex-col gap-3 pt-1 sm:flex-row">
          {chat && (
            <Button
              href={chat}
              variant="accent"
              size="lg"
              className="flex-1"
              leftIcon={<WhatsAppIcon className="size-4" />}
            >
              Send on WhatsApp
            </Button>
          )}
          <Button
            href={trackingPath(kind, token)}
            variant="outline"
            size="lg"
            className="flex-1"
            rightIcon={<ArrowRight className="size-4" aria-hidden="true" />}
          >
            {TRACK_LABEL[kind]}
          </Button>
        </div>

        {chat && (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Sending the message on WhatsApp is optional, but it helps Fufs confirm faster.
          </p>
        )}
      </div>
      <div className="border-t border-border bg-surface-subtle/40 px-6 py-4 sm:px-10">
        <Link href={secondaryHref} className="text-sm font-medium text-muted-foreground hover:text-accent">
          {secondaryLabel} →
        </Link>
      </div>
    </div>
  );
}
