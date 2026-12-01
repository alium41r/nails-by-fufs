/**
 * Ready-written messages the studio sends customers, mostly on WhatsApp.
 *
 * Pure text builders: the screens turn them into wa.me / mailto links, so the
 * owner taps once, reads the message in WhatsApp and presses send. Written in
 * Fufs's own voice — warm, short, first person — and never promising anything
 * the studio has not decided (no dates, prices or guarantees are invented).
 */

import type { OrderStatus } from "@/lib/order-status";
import { firstName } from "@/lib/whatsapp";

/* -------------------------------------------------------------------------- */
/* Couriers                                                                    */
/* -------------------------------------------------------------------------- */

/** The couriers most Pakistani studios post with, in a sensible order. */
export const COURIERS = ["TCS", "Leopards", "M&P", "PostEx", "Trax", "Call Courier", "Pakistan Post"] as const;

export const COURIER_NAME_MAX = 60;
export const TRACKING_NUMBER_MAX = 80;

/* -------------------------------------------------------------------------- */
/* Orders                                                                      */
/* -------------------------------------------------------------------------- */

export type OrderTemplateId = "received" | "confirmed" | "in_progress" | "shipped" | "completed" | "cancelled";

export const ORDER_TEMPLATES: readonly { id: OrderTemplateId; label: string }[] = [
  { id: "received", label: "Order received" },
  { id: "confirmed", label: "Order confirmed + payment" },
  { id: "in_progress", label: "Being made" },
  { id: "shipped", label: "Shipped + tracking" },
  { id: "completed", label: "Delivered — thank you" },
  { id: "cancelled", label: "Order cancelled" },
];

export interface OrderMessageContext {
  customerName: string | null;
  /** Short reference, e.g. "3F9A12BC". */
  reference: string;
  /** Formatted total ("PKR 4500.00"), or null when the studio still has to price it. */
  total: string | null;
  /** The studio's own payment instructions (`content.payment.instructions`). */
  paymentInstructions: string;
  courier: string | null;
  trackingNumber: string | null;
  /** Absolute (or site-relative) link to the customer's tracking page. */
  trackingUrl: string | null;
  /** How the studio signs off, e.g. "Fufs". */
  signature: string;
}

/** The message that fits an order's current step. */
export function orderTemplateForStatus(status: OrderStatus): OrderTemplateId {
  switch (status) {
    case "requested":
    case "pending_payment":
    case "confirmed":
      return "confirmed";
    case "in_progress":
      return "in_progress";
    case "shipped":
      return "shipped";
    case "completed":
      return "completed";
    case "cancelled":
      return "cancelled";
  }
}

function lines(...parts: (string | null | false | undefined)[]): string {
  return parts.filter((part): part is string => typeof part === "string" && part.trim().length > 0).join("\n\n");
}

export function orderMessage(id: OrderTemplateId, context: OrderMessageContext): string {
  const hi = `Hi ${firstName(context.customerName)}!`;
  const ref = `order ${context.reference}`;
  const track = context.trackingUrl ? `You can follow your order here: ${context.trackingUrl}` : null;
  const sign = `Thank you,\n${context.signature}`;

  switch (id) {
    case "received":
      return lines(
        `${hi} Thank you for your ${ref}. I have it and will message you shortly to confirm the details.`,
        track,
        sign,
      );
    case "confirmed":
      return lines(
        `${hi} Your ${ref} is confirmed.`,
        context.total ? `Total: ${context.total}` : "I'll send you the total, including delivery, shortly.",
        context.paymentInstructions.trim() || null,
        track,
        sign,
      );
    case "in_progress":
      return lines(
        `${hi} I've started making your set by hand (${ref}). I'll let you know as soon as it's on its way.`,
        track,
        sign,
      );
    case "shipped":
      return lines(
        `${hi} Your set is on its way!`,
        [
          context.courier ? `Courier: ${context.courier}` : null,
          context.trackingNumber ? `Tracking number: ${context.trackingNumber}` : null,
        ].filter(Boolean).join("\n") || null,
        track,
        sign,
      );
    case "completed":
      return lines(
        `${hi} I hope you love your new nails. Thank you so much for ordering from me — I'd love to see a photo of them on if you get a moment.`,
        sign,
      );
    case "cancelled":
      return lines(
        `${hi} Your ${ref} has been cancelled. If this is unexpected, or you'd like to order again, just reply to this message.`,
        sign,
      );
  }
}

/* -------------------------------------------------------------------------- */
/* Custom requests                                                             */
/* -------------------------------------------------------------------------- */

export type CustomTemplateId = "reviewing" | "details" | "accepted" | "declined";

export const CUSTOM_TEMPLATES: readonly { id: CustomTemplateId; label: string }[] = [
  { id: "reviewing", label: "Got your request" },
  { id: "details", label: "Ask for more details" },
  { id: "accepted", label: "Yes, I'll make it" },
  { id: "declined", label: "Sorry, can't this time" },
];

export interface CustomMessageContext {
  customerName: string | null;
  /** The customer's needed-by date in words, if they gave one. */
  neededBy: string | null;
  signature: string;
  trackingUrl: string | null;
}

/** The message that fits a custom request's current state. */
export function customTemplateForStatus(status: string): CustomTemplateId {
  if (status === "accepted") return "accepted";
  if (status === "declined") return "declined";
  return "reviewing";
}

export function customMessage(id: CustomTemplateId, context: CustomMessageContext): string {
  const hi = `Hi ${firstName(context.customerName)}!`;
  const sign = `${context.signature}`;
  const track = context.trackingUrl ? `You can check on your request here: ${context.trackingUrl}` : null;

  switch (id) {
    case "reviewing":
      return lines(
        `${hi} Thank you for your custom set request. I'm looking at your ideas now and will come back to you soon with a price and timing.`,
        track,
        sign,
      );
    case "details":
      return lines(
        `${hi} Thank you for your custom set request. Could you send me a little more detail — a photo of your nails and any colours or designs you love?`,
        sign,
      );
    case "accepted":
      return lines(
        `${hi} I'd love to make your custom set. Let's agree the final design, price and timing${context.neededBy ? ` so it's ready for ${context.neededBy}` : ""}.`,
        track,
        sign,
      );
    case "declined":
      return lines(
        `${hi} Thank you so much for your custom set request. I'm sorry, I can't take this one on${context.neededBy ? ` in time for ${context.neededBy}` : " right now"}. I'd love to make something for you another time.`,
        sign,
      );
  }
}

/* -------------------------------------------------------------------------- */
/* Bookings                                                                    */
/* -------------------------------------------------------------------------- */

export type BookingTemplateId = "confirmed" | "declined" | "reminder";

export interface BookingMessageContext {
  customerName: string | null;
  /** "Friday 4 December at 2 pm" */
  when: string;
  /** Studio address, if any. */
  location: string | null;
  signature: string;
}

export function bookingMessage(id: BookingTemplateId, context: BookingMessageContext): string {
  const hi = `Hi ${firstName(context.customerName)}!`;
  const sign = context.signature;
  switch (id) {
    case "confirmed":
      return lines(
        `${hi} Your appointment is confirmed for ${context.when}.`,
        context.location ? `The studio is at ${context.location}.` : null,
        "If you need to change the time, just reply to this message.",
        sign,
      );
    case "reminder":
      return lines(
        `${hi} A little reminder of your appointment on ${context.when}. See you soon!`,
        context.location ? `The studio is at ${context.location}.` : null,
        sign,
      );
    case "declined":
      return lines(
        `${hi} Thank you for your booking request for ${context.when}. I'm sorry, I can't make that time work. Would another day suit you?`,
        sign,
      );
  }
}

/* -------------------------------------------------------------------------- */
/* Links                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * WhatsApp "share" link with no number: WhatsApp asks which chat to send it to.
 * Used when a customer gave no number (custom requests only collect email and
 * Instagram).
 */
export function whatsAppShareLink(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message.trim())}`;
}

export function emailLink(to: string | null | undefined, subject: string, body: string): string | null {
  const address = (to ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return null;
  return `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Opens a direct-message thread on Instagram. Instagram does not accept prefilled text. */
export function instagramDmLink(handle: string | null | undefined): string | null {
  const clean = (handle ?? "")
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/\/.*$/, "");
  return /^[\w.]{1,30}$/.test(clean) ? `https://ig.me/m/${clean}` : null;
}

/** "tel:" link with only the characters a dialler understands. */
export function telLink(phone: string | null | undefined): string | null {
  const digits = (phone ?? "").replace(/[^+\d]/g, "");
  return digits.length >= 7 ? `tel:${digits}` : null;
}
