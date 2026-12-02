import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { InstagramIcon, WhatsAppIcon } from "@/components/ui/BrandIcons";
import { contactHero, contactWhatsApp } from "@/data/contact";
import { getSiteContent } from "@/lib/site-content";
import { instagramUrlFor, whatsAppNumberFor } from "@/lib/site-content-schema";
import { whatsAppLink } from "@/lib/whatsapp";
import { ArrowRight, CalendarHeart, Mail, MapPin, Phone, Sparkles } from "lucide-react";
import { PageText } from "@/components/studio/InlineEdit";
import { StudioContent } from "@/components/studio/StudioContent";

export const metadata: Metadata = {
  title: "Contact the Studio — Nails by Fufs",
  description:
    "Message Nails by Fufs on WhatsApp, or call or email the studio, about sizing, orders and custom sets.",
};

const POLICY_LINKS = [
  { label: "Shipping", href: "/shipping-policy" },
  { label: "Returns & refunds", href: "/returns-refunds" },
  { label: "Privacy", href: "/privacy-policy" },
  { label: "Terms", href: "/terms" },
];

/**
 * The studio's public contact details are owner-managed (`site.contact` and
 * `site.identity`), the same documents the policy pages read, so correcting a
 * phone number in the admin updates every page at once.
 *
 * WhatsApp leads: it is how almost every customer conversation happens. Phone,
 * email and Instagram (when set) are the alternatives.
 */
export default async function ContactPage() {
  const { identity, contact } = await getSiteContent();

  const whatsappHref = whatsAppLink(whatsAppNumberFor(contact), contactWhatsApp.message);
  const instagramHref = instagramUrlFor(contact);
  const phoneDigits = contact.phone.replace(/[^\d+]/g, "");
  const address = contact.addressLines.filter(Boolean).join(", ");

  const methods = [
    phoneDigits && {
      key: "phone",
      href: `tel:${phoneDigits}`,
      label: "Call",
      value: contact.phone,
      icon: Phone,
      external: false,
    },
    contact.email && {
      key: "email",
      href: `mailto:${contact.email}`,
      label: "Email",
      value: contact.email,
      icon: Mail,
      external: false,
    },
    instagramHref && {
      key: "instagram",
      href: instagramHref,
      label: "Instagram",
      value: `@${contact.instagram.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/$/, "")}`,
      icon: InstagramIcon,
      external: true,
    },
  ].filter(Boolean) as {
    key: string;
    href: string;
    label: string;
    value: string;
    icon: React.ComponentType<{ className?: string }>;
    external: boolean;
  }[];

  return (
    <Shell>
      <div className="bg-background pb-16 pt-4 sm:pb-24 sm:pt-8">
        <Container size="default">
          <div className="flex flex-col gap-12 sm:gap-16">
            <div className="flex flex-col gap-6">
              <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Contact" }]} />

              <div className="mx-auto flex max-w-2xl flex-col gap-3 text-center animate-rise">
                <span className="eyebrow text-accent"><PageText id="contact.hero.eyebrow" label="Eyebrow">{contactHero.eyebrow}</PageText></span>
                <h1 className="font-display text-4xl font-light tracking-tight text-foreground text-balance sm:text-5xl lg:text-6xl">
                  <PageText id="contact.hero.title" label="Title">{contactHero.title}</PageText>
                </h1>
                <p className="mx-auto max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                  <PageText id="contact.hero.text" label="Intro">{contactHero.description}</PageText>
                </p>
              </div>
            </div>

            <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
              {/* Primary: WhatsApp */}
              {whatsappHref && (
                <section
                  aria-labelledby="whatsapp-heading"
                  className="relative overflow-hidden rounded-3xl border border-accent/30 bg-accent-subtle/60 px-6 py-8 text-center sm:px-10 sm:py-10"
                >
                  <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-accent/20 blur-3xl" />
                  <div className="relative flex flex-col items-center gap-4">
                    <span className="inline-flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-soft">
                      <WhatsAppIcon className="size-7" />
                    </span>
                    <div className="flex flex-col gap-1.5">
                      <h2 id="whatsapp-heading" className="font-display text-3xl font-light tracking-tight text-foreground sm:text-4xl">
                        <PageText id="contact.whatsapp.title" label="Title">{contactWhatsApp.title}</PageText>
                      </h2>
                      <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
                        <PageText id="contact.whatsapp.text" label="Text">{contactWhatsApp.description}</PageText>
                      </p>
                    </div>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-13 min-h-[52px] w-full max-w-xs items-center justify-center gap-2.5 rounded-full bg-accent px-8 text-xs font-medium uppercase tracking-[0.14em] text-accent-foreground shadow-soft transition-[background-color,transform] hover:bg-accent-hover active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-[13px]"
                    >
                      <WhatsAppIcon className="size-5" /><PageText id="contact.whatsapp.button" label="Button">
                      Chat on WhatsApp
                    </PageText></a>
                    <p className="text-xs text-muted-foreground">{whatsAppNumberFor(contact)}</p>
                  </div>
                </section>
              )}

              {/* Other ways */}
              {methods.length > 0 && (
                <ul className={`grid grid-cols-1 gap-3 ${methods.length > 2 ? "sm:grid-cols-3" : methods.length === 2 ? "sm:grid-cols-2" : ""}`}>
                  {methods.map(({ key, href, label, value, icon: Icon, external }) => (
                    <li key={key}>
                      <a
                        href={href}
                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="group/method flex h-full min-h-16 items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition-[border-color,box-shadow] hover:border-accent/50 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-accent">
                          <Icon className="size-5" />
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <span className="text-xs text-muted-foreground"><PageText id={`contact.method.${key}`} label="Label">{label}</PageText></span>
                          <span className="truncate text-sm font-medium text-foreground transition-colors group-hover/method:text-accent">
                            {value}
                          </span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              {address && (
                <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-surface-subtle/50 p-4">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-accent">
                    <MapPin className="size-5" aria-hidden="true" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="text-xs text-muted-foreground">Studio</span>
                    <span className="text-sm text-foreground">
                      {address}
                      {contact.country ? `, ${contact.country}` : ""}
                    </span>
                  </span>
                </div>
              )}
            </div>

            {/* Helpful next steps */}
            <div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
              <Link
                href="/custom"
                className="group/next flex flex-col gap-2 rounded-2xl border border-border bg-surface p-5 transition-[border-color,box-shadow] hover:border-accent/50 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-6"
              >
                <Sparkles className="size-5 text-accent" aria-hidden="true" />
                <span className="font-display text-xl font-light text-foreground sm:text-2xl"><PageText id="contact.next.custom.title" label="Card title">Want a custom set?</PageText></span>
                <span className="text-sm text-muted-foreground"><PageText id="contact.next.custom.text" label="Card text">Share your idea and photos in one short form.</PageText></span>
                <span className="inline-flex items-center gap-1.5 pt-1 text-sm text-accent"><PageText id="contact.next.custom.link" label="Link">
                  Request a custom set
                  </PageText><ArrowRight className="size-4 transition-transform group-hover/next:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
              <Link
                href="/book-appointment"
                className="group/next flex flex-col gap-2 rounded-2xl border border-border bg-surface p-5 transition-[border-color,box-shadow] hover:border-accent/50 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-6"
              >
                <CalendarHeart className="size-5 text-accent" aria-hidden="true" />
                <span className="font-display text-xl font-light text-foreground sm:text-2xl"><PageText id="contact.next.book.title" label="Card title">Visit the studio</PageText></span>
                <span className="text-sm text-muted-foreground"><PageText id="contact.next.book.text" label="Card text">Book a time to have your set applied in the studio.</PageText></span>
                <span className="inline-flex items-center gap-1.5 pt-1 text-sm text-accent"><PageText id="contact.next.book.link" label="Link">
                  Book an appointment
                  </PageText><ArrowRight className="size-4 transition-transform group-hover/next:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            </div>

            {/* Business information, as published on the policy pages */}
            <section
              aria-labelledby="business-information-heading"
              className="mx-auto flex w-full max-w-3xl flex-col gap-4 border-t border-border pt-10"
            >
              <h2 id="business-information-heading" className="font-display text-2xl font-light text-foreground"><PageText id="contact.business.title" label="Title">
                Business information
              </PageText></h2>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
                <dt className="text-muted-foreground">Business name</dt>
                <dd className="text-foreground">{identity.name}</dd>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="break-words text-foreground"><StudioContent target={{ key: "site.contact", field: "email", label: "Email" }}>{contact.email}</StudioContent></dd>
                <dt className="text-muted-foreground">Phone</dt>
                <dd className="text-foreground"><StudioContent target={{ key: "site.contact", field: "phone", label: "Phone" }}>{contact.phone}</StudioContent></dd>
                <dt className="text-muted-foreground">Address</dt>
                <dd className="text-foreground">{address}</dd>
                <dt className="text-muted-foreground">Country</dt>
                <dd className="text-foreground"><StudioContent target={{ key: "site.contact", field: "country", label: "Country" }}>{contact.country}</StudioContent></dd>
              </dl>
              <p className="flex flex-wrap gap-x-4 gap-y-2 pt-2 text-sm">
                {POLICY_LINKS.map((policy) => (
                  <Link
                    key={policy.href}
                    href={policy.href}
                    className="rounded-full text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <PageText id={`contact.policy.${policy.href.slice(1)}`} label="Link">{policy.label}</PageText>
                  </Link>
                ))}
              </p>
            </section>
          </div>
        </Container>
      </div>
    </Shell>
  );
}
