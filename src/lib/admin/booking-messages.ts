/**
 * Ready-to-send WhatsApp messages for appointment bookings.
 *
 * The owner replies to almost every booking on WhatsApp. These are the four
 * replies she sends most, written once so a reply is one tap: open the chat
 * with the message already typed, read it, press send.
 *
 * Pure module: safe on server and client.
 */

import { formatDate, formatDuration, formatTime } from "@/lib/booking";
import { firstName } from "@/lib/whatsapp";

export type BookingMessageId = "received" | "confirmed" | "declined" | "reminder";

export interface BookingMessageInput {
  name: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:mm" */
  time: string;
  location: string;
  /** Short reference, e.g. "3F9A12BC". */
  reference: string;
  /** Appointment length in minutes, for the confirmation. */
  slotMinutes?: number;
  /** Full link to the booking page, offered when a time is declined. */
  bookingUrl?: string;
}

export interface BookingMessage {
  id: BookingMessageId;
  /** What the owner sees on the picker. */
  label: string;
  text: string;
}

export const BOOKING_MESSAGE_LABELS: Record<BookingMessageId, string> = {
  received: "Request received",
  confirmed: "Confirm the time",
  declined: "Can't do that time",
  reminder: "Reminder for tomorrow",
};

export function bookingMessage(id: BookingMessageId, input: BookingMessageInput): string {
  const hi = `Hi ${firstName(input.name)}!`;
  const when = `${formatDate(input.date)} at ${formatTime(input.time)}`;
  const ref = `(ref ${input.reference})`;
  switch (id) {
    case "received":
      return `${hi} Thank you for your appointment request for ${when} ${ref}. I'll check my diary and confirm with you shortly. — Fufs`;
    case "confirmed": {
      const length = input.slotMinutes ? ` It takes about ${formatDuration(input.slotMinutes)}.` : "";
      return `${hi} Your appointment is confirmed for ${when} at ${input.location} ${ref}.${length} I'll send you the exact directions before you come. See you then! — Fufs`;
    }
    case "declined": {
      const where = input.bookingUrl ? ` at ${input.bookingUrl}` : " on the website";
      return `${hi} Thank you for asking for ${when} ${ref}. I'm so sorry, I can't do that time. Please pick another time that suits you${where}, or reply here and we'll find one together. — Fufs`;
    }
    case "reminder":
      return `${hi} Just a reminder of your appointment tomorrow, ${when}, at ${input.location} ${ref}. Reply here if anything changes. See you soon! — Fufs`;
  }
}

/** Every message, in the order the picker shows them. */
export function bookingMessages(input: BookingMessageInput): BookingMessage[] {
  return (Object.keys(BOOKING_MESSAGE_LABELS) as BookingMessageId[]).map((id) => ({
    id,
    label: BOOKING_MESSAGE_LABELS[id],
    text: bookingMessage(id, input),
  }));
}

/** The message that fits a booking's status best, for the one-tap button. */
export function suggestedBookingMessage(
  status: string,
  isTomorrow: boolean,
): BookingMessageId {
  if (status === "confirmed") return isTomorrow ? "reminder" : "confirmed";
  if (status === "declined") return "declined";
  return "received";
}
