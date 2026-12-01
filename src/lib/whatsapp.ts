/**
 * WhatsApp click-to-chat helpers.
 *
 * Almost every customer conversation for a Pakistani studio happens on
 * WhatsApp, so both sides of the site hand off there with the message already
 * written: customers send their order reference in one tap, and the studio
 * replies to a customer with a status update in one tap.
 *
 * Uses the public `https://wa.me/<number>?text=` link format — no API key, no
 * account, nothing stored. Pure functions, safe on server and client.
 */

/**
 * Normalises a phone number to the international digits wa.me expects.
 *
 * Pakistani numbers are written many ways: `0308 1364285`, `+92 308 1364285`,
 * `92-308-1364285`, `3081364285`. All of them become `923081364285`. A number
 * that already carries another country code is kept as typed (digits only).
 * Returns null when there are too few digits to be a real number.
 */
export function toWhatsAppNumber(raw: string | null | undefined, defaultCountryCode = "92"): string | null {
  if (!raw) return null;
  let digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = defaultCountryCode + digits.slice(1);
  else if (digits.length === 10 && digits.startsWith("3")) digits = defaultCountryCode + digits;
  digits = digits.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

/** A wa.me link, or null when the number cannot be used. */
export function whatsAppLink(phone: string | null | undefined, message?: string): string | null {
  const number = toWhatsAppNumber(phone);
  if (!number) return null;
  const text = message?.trim();
  return text ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : `https://wa.me/${number}`;
}

/** Short, human order reference: the first 8 characters of the row id, upper-cased. */
export function shortReference(id: string): string {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

/** First name for a friendly greeting ("Ayesha Khan" → "Ayesha"). */
export function firstName(name: string | null | undefined): string {
  const first = (name ?? "").trim().split(/\s+/)[0];
  return first || "there";
}
