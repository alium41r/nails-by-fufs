"use server";

import { saveContentDocuments, type ContentActionResult } from "@/app/admin/content-actions";
import { getAdminUser } from "@/lib/admin/auth";
import { toWhatsAppNumber } from "@/lib/whatsapp";
import { getSiteContent } from "@/lib/site-content";
import { isValidLinkHref } from "@/lib/site-content-schema";

/**
 * The one "Website & settings" form: contact, payments, announcement bar, shop
 * name and the footer's social links, saved together.
 *
 * Fields the form does not show (the homepage's own search listing, the loading
 * screen's tagline, the governing-law line…) are carried over from what is
 * stored, so simplifying the form never silently resets them. Every document
 * still goes through `saveContentDocuments`, which re-checks the admin and runs
 * the storefront's own parsers before anything is written.
 */

export interface StudioSettingsInput {
  name: string;
  tagline: string;
  metaTitle: string;
  metaDescription: string;
  email: string;
  phone: string;
  /** Empty means "same as phone". */
  whatsapp: string;
  instagram: string;
  /** Newline-separated. */
  address: string;
  paymentInstructions: string;
  announcementOn: boolean;
  announcementText: string;
  announcementHref: string;
  socials: { key: string; label: string; href: string; enabled: boolean }[];
}

const UNAUTHORIZED = { ok: false as const, error: "Please sign in again." };

export async function saveStudioSettings(input: StudioSettingsInput): Promise<ContentActionResult> {
  if (!(await getAdminUser())) return UNAUTHORIZED;

  const clean = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
  const name = clean(input.name, 80);
  if (!name) return { ok: false, error: "Your shop needs a name." };

  const email = clean(input.email, 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "That email address doesn't look right." };
  }
  const phone = clean(input.phone, 40);
  if (phone && !/\d/.test(phone)) return { ok: false, error: "The phone number needs some digits." };
  const whatsapp = clean(input.whatsapp, 40);
  if (whatsapp && !toWhatsAppNumber(whatsapp)) {
    return { ok: false, error: "The WhatsApp number doesn't look right. Try something like 0300 1234567." };
  }
  const instagram = clean(input.instagram, 200).replace(/^@/, "");
  if (instagram && !/^https?:\/\//i.test(instagram) && !/^[\w.]{1,30}$/.test(instagram)) {
    return { ok: false, error: "Enter your Instagram name without spaces, like nailsbyfufs." };
  }

  const announcementText = clean(input.announcementText, 140);
  const announcementHref = clean(input.announcementHref, 300);
  if (announcementHref && !isValidLinkHref(announcementHref)) {
    return { ok: false, error: "Choose a page for the announcement link." };
  }
  if (input.announcementOn && !announcementText) {
    return { ok: false, error: "Write a short announcement, or switch the bar off." };
  }

  const socials = (Array.isArray(input.socials) ? input.socials : [])
    .slice(0, 12)
    .map((entry, index) => ({
      key: clean(entry?.key, 60) || `social-${index + 1}`,
      label: clean(entry?.label, 40),
      href: clean(entry?.href, 300),
      enabled: entry?.enabled !== false,
    }))
    .filter((entry) => entry.label || entry.href);
  if (socials.some(({ label, href }) => !label || !/^https?:\/\//i.test(href) || !isValidLinkHref(href))) {
    return { ok: false, error: "Each social link needs a name and a full web address starting with https://." };
  }

  const current = await getSiteContent();
  const tagline = clean(input.tagline, 120);
  const taglineChanged = tagline !== current.identity.tagline;

  return saveContentDocuments([
    {
      key: "site.identity",
      value: {
        ...current.identity,
        name,
        tagline,
        // One tagline now: the footer and phone menu follow it when it changes.
        ...(taglineChanged ? { footerTagline: tagline, mobileTagline: tagline } : {}),
        metaTitle: clean(input.metaTitle, 120) || current.identity.metaTitle,
        metaDescription: clean(input.metaDescription, 300),
      },
    },
    {
      key: "site.contact",
      value: {
        ...current.contact,
        email,
        phone,
        whatsapp,
        instagram,
        addressLines: clean(input.address, 400)
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      },
    },
    { key: "studio.payment", value: { instructions: clean(input.paymentInstructions, 1000) } },
    {
      key: "site.announcement",
      value: { enabled: Boolean(input.announcementOn), text: announcementText, href: announcementHref },
    },
    { key: "site.socials", value: socials },
  ]);
}
