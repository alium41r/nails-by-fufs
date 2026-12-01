import "server-only";

import { headers } from "next/headers";

/**
 * The site's own origin, for links the studio pastes into WhatsApp.
 *
 * Taken from the request the owner is making (so it is right on the live
 * domain, a preview deployment and localhost alike). Falls back to an empty
 * string, which leaves the link site-relative rather than wrong.
 */
export async function siteOrigin(): Promise<string> {
  try {
    const list = await headers();
    const host = (list.get("x-forwarded-host") ?? list.get("host") ?? "").split(",")[0].trim();
    if (!/^[a-z0-9.-]+(:\d{1,5})?$/i.test(host)) return "";
    const forwarded = (list.get("x-forwarded-proto") ?? "").split(",")[0].trim();
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host) || host.endsWith(".localhost");
    const protocol = forwarded === "http" || forwarded === "https" ? forwarded : local ? "http" : "https";
    return `${protocol}://${host}`;
  } catch {
    return "";
  }
}

export function orderTrackingUrl(origin: string, token: string): string {
  return `${origin}/track/order/${token}`;
}

export function customTrackingUrl(origin: string, token: string): string {
  return `${origin}/track/custom/${token}`;
}

export function bookingTrackingUrl(origin: string, token: string): string {
  return `${origin}/track/booking/${token}`;
}
