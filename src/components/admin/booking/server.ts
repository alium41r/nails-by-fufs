import "server-only";

import { headers } from "next/headers";

/**
 * The public booking page's full URL on the host the admin is using, for the
 * "pick another time" message. Falls back to no link when the host is unknown.
 */
export async function bookingPageUrl(): Promise<string | undefined> {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host");
  if (!host || !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return undefined;
  const forwarded = list.get("x-forwarded-proto");
  const proto = forwarded === "http" || forwarded === "https"
    ? forwarded
    : /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? "http" : "https";
  return `${proto}://${host}/book-appointment`;
}
