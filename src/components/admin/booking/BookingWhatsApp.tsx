"use client";

import React, { useState } from "react";

import { adminButtonClass } from "@/components/admin/ui/controls";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import type { BookingMessage, BookingMessageId } from "@/lib/admin/booking-messages";
import { whatsAppLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

/** A WhatsApp button with the message already written. Hidden when the number is unusable. */
export function WhatsAppLinkButton({
  phone,
  message,
  label = "WhatsApp",
  size = "sm",
  variant = "secondary",
  className,
}: {
  phone: string;
  message?: string;
  label?: string;
  size?: "sm" | "md";
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const href = whatsAppLink(phone, message);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(adminButtonClass(variant, size), className)}
    >
      <WhatsAppIcon className="size-4" />
      {label}
    </a>
  );
}

/**
 * Choose a ready-made reply, read it, open WhatsApp with it typed in.
 *
 * The suggested message (from the booking's status) is pre-selected so the
 * usual case is a single tap on "Open WhatsApp".
 */
export function BookingMessagePicker({
  phone,
  messages,
  suggested,
}: {
  phone: string;
  messages: BookingMessage[];
  suggested: BookingMessageId;
}) {
  const [chosen, setChosen] = useState<BookingMessageId>(suggested);
  const message = messages.find((entry) => entry.id === chosen) ?? messages[0];
  const href = whatsAppLink(phone, message?.text);

  if (!href) {
    return (
      <p className="text-sm text-muted-foreground">
        This phone number can&apos;t be opened in WhatsApp. Use the call button instead.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 sm:p-5">
      <div role="radiogroup" aria-label="Message to send" className="flex flex-wrap gap-2">
        {messages.map((entry) => {
          const selected = entry.id === chosen;
          return (
            <button
              key={entry.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setChosen(entry.id)}
              className={cn(
                "min-h-10 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30",
                selected
                  ? "border-accent bg-accent-subtle text-accent"
                  : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground",
              )}
            >
              {entry.label}
            </button>
          );
        })}
      </div>
      <p className="whitespace-pre-line rounded-lg bg-surface-subtle/70 p-3.5 text-sm leading-relaxed text-foreground">
        {message?.text}
      </p>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(adminButtonClass("primary", "md"), "w-full sm:w-fit")}
      >
        <WhatsAppIcon className="size-4" />
        Open WhatsApp with this message
      </a>
    </div>
  );
}
