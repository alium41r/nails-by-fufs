"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Mail, MessageCircle, X } from "lucide-react";

import { adminButtonClass, type ButtonSize } from "@/components/admin/ui/controls";
import { InstagramIcon, WhatsAppIcon } from "@/components/ui/BrandIcons";
import { emailLink, instagramDmLink, whatsAppShareLink } from "@/lib/admin/message-templates";
import { whatsAppLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

export interface MessageTemplate {
  id: string;
  label: string;
  text: string;
}

export interface MessageChannels {
  /** Customer phone; WhatsApp opens straight in their chat. */
  phone?: string | null;
  email?: string | null;
  emailSubject?: string;
  instagram?: string | null;
}

/** Where the message goes: WhatsApp chat, WhatsApp share sheet, or email. */
function sendLinks(text: string, channels: MessageChannels) {
  const direct = whatsAppLink(channels.phone, text);
  return {
    whatsapp: direct ?? whatsAppShareLink(text),
    whatsappDirect: Boolean(direct),
    email: emailLink(channels.email, channels.emailSubject ?? "Your order", text),
    instagram: instagramDmLink(channels.instagram),
  };
}

export function CopyButton({ text, label = "Copy text", className }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        } catch {
          window.prompt("Copy this message:", text);
        }
      }}
      className={cn(adminButtonClass("secondary", "sm"), className)}
    >
      {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}

/**
 * The one WhatsApp button that fits right now — "Send: Order confirmed" —
 * prefilled with the message for the item's current step.
 */
export function WhatsAppButton({
  text,
  phone,
  label = "WhatsApp",
  size = "md",
  className,
}: {
  text: string;
  phone?: string | null;
  label?: string;
  size?: ButtonSize;
  className?: string;
}) {
  const href = whatsAppLink(phone, text) ?? whatsAppShareLink(text);
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cn(adminButtonClass("whatsapp", size), className)}>
      <WhatsAppIcon className="size-[18px]" />
      {label}
    </a>
  );
}

/**
 * "Message customer": every ready-written message for this item. Tap one to
 * read it, then send it on WhatsApp, by email or copy it for Instagram.
 * A native dialog, so it is a proper sheet on a phone and keyboard-friendly.
 */
export function MessageMenu({
  templates,
  channels,
  label = "Message customer",
  size = "md",
  className,
}: {
  templates: MessageTemplate[];
  channels: MessageChannels;
  label?: string;
  size?: ButtonSize;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(templates[0]?.id ?? "");
  const headingId = useId();
  const current = templates.find((template) => template.id === selected) ?? templates[0];
  if (!current) return null;
  const links = sendLinks(current.text, channels);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        className={cn(adminButtonClass("secondary", size), className)}
      >
        <MessageCircle className="size-4" aria-hidden="true" />
        {label}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={headingId}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        className="m-auto mb-0 w-full max-w-lg rounded-t-2xl border border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50 sm:mb-auto sm:rounded-2xl"
      >
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h2 id={headingId} className="text-base font-semibold">{label}</h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="grid size-11 place-items-center rounded-lg hover:bg-surface-subtle"
            >
              <X className="size-5" aria-hidden="true" />
              <span className="sr-only">Close</span>
            </button>
          </div>

          <div className="grid gap-4 overflow-y-auto p-4">
            <div role="radiogroup" aria-label="Choose a message" className="flex flex-wrap gap-2">
              {templates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  role="radio"
                  aria-checked={template.id === current.id}
                  onClick={() => setSelected(template.id)}
                  className={cn(
                    "min-h-10 rounded-full border px-3.5 text-sm font-medium transition-colors",
                    template.id === current.id
                      ? "border-accent bg-accent-subtle text-accent"
                      : "border-border text-muted-foreground hover:border-accent/50 hover:text-foreground",
                  )}
                >
                  {template.label}
                </button>
              ))}
            </div>

            <p className="whitespace-pre-line rounded-xl bg-surface-subtle/70 p-4 text-sm leading-relaxed text-foreground">
              {current.text}
            </p>

            <div className="flex flex-wrap gap-2">
              <a href={links.whatsapp} target="_blank" rel="noreferrer" className={cn(adminButtonClass("whatsapp", "lg"), "flex-1")}>
                <WhatsAppIcon className="size-5" />
                {links.whatsappDirect ? "Send on WhatsApp" : "Share on WhatsApp"}
              </a>
              {links.email && (
                <a href={links.email} className={cn(adminButtonClass("secondary", "lg"), "flex-1")}>
                  <Mail className="size-5" aria-hidden="true" />
                  Email
                </a>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton text={current.text} />
              {links.instagram && (
                <a href={links.instagram} target="_blank" rel="noreferrer" className={adminButtonClass("secondary", "sm")}>
                  <InstagramIcon className="size-4" />
                  Open Instagram chat
                </a>
              )}
            </div>
            {!links.whatsappDirect && (
              <p className="text-xs text-muted-foreground">No WhatsApp number was given, so WhatsApp will ask which chat to send it to.</p>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
