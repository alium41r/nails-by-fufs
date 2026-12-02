import React from "react";
import type { Metadata } from "next";

import Link from "next/link";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { FaqAccordion } from "@/components/faq/FaqAccordion";
import { StudioBoundary } from "@/components/studio/StudioBoundary";
import { StudioContent } from "@/components/studio/StudioContent";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import { getSiteContent } from "@/lib/site-content";
import { whatsAppNumberFor } from "@/lib/site-content-schema";
import { whatsAppLink } from "@/lib/whatsapp";
import { ArrowUpRight, Mail, Package, RotateCcw, Ruler, Sparkles, Truck } from "lucide-react";
import { PageText } from "@/components/studio/InlineEdit";

/**
 * The Help hub (`/faq`).
 *
 * Quick links to the things people most often come looking for, then every
 * question with search-as-you-type, then a way to ask Fufs directly.
 *
 * Hero copy, categories, questions, answers, the closing call to action and the
 * note under the list are all owner-managed through the `page.faq` document; the
 * quick links are site structure and live in code.
 */

/*
 * Metadata stays a static export rather than `generateMetadata()`, and that is
 * deliberate: a page-level `generateMetadata` is fine, but this page's title and
 * description describe the page rather than its content, and reading them from
 * the database would add a query to every crawl for no editing benefit. The FAQ
 * *content* is what the owner manages here.
 */
export const metadata: Metadata = {
  title: "Help & FAQ — Nails by Fufs",
  description:
    "Answers about sizing, ordering, delivery, returns and caring for your handmade press-on nails.",
};

type QuickLink = {
  href: string;
  title: string;
  text: string;
  icon: React.ComponentType<{ className?: string }>;
  external?: boolean;
};

export default async function FaqPage() {
  const { faq, contact } = await getSiteContent();
  const whatsappHref = whatsAppLink(whatsAppNumberFor(contact), "Hi Fufs! I have a question.");

  const quickLinks: QuickLink[] = [
    { href: "/size-guide", title: "Find my size", text: "Measure in two minutes", icon: Ruler },
    { href: "/track", title: "Track my order", text: "See where your order is", icon: Package },
    { href: "/how-it-works", title: "How it works", text: "From choosing to wearing", icon: Sparkles },
    { href: "/shipping-policy", title: "Shipping", text: "How delivery works", icon: Truck },
    { href: "/returns-refunds", title: "Returns", text: "If something isn’t right", icon: RotateCcw },
    whatsappHref
      ? { href: whatsappHref, title: "Chat on WhatsApp", text: "The quickest way to ask", icon: WhatsAppIcon, external: true }
      : { href: "/contact", title: "Contact", text: "Email or call the studio", icon: Mail },
  ];

  return (
    <StudioBoundary>
      <Shell>
        <div className="bg-background pb-16 pt-4 sm:pb-24 sm:pt-8">
          <Container size="wide">
            <div className="flex flex-col gap-12 sm:gap-16">
              <div className="flex flex-col gap-6">
                <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Help" }]} />

                <div className="mx-auto flex max-w-2xl flex-col gap-3 text-center animate-rise">
                  <StudioContent
                    target={{ key: "page.faq", field: "hero.eyebrow", label: "Eyebrow" }}
                    className="eyebrow text-accent"
                  >
                    {faq.hero.eyebrow}
                  </StudioContent>

                  <h1 className="font-display text-4xl font-light tracking-tight text-foreground text-balance sm:text-5xl lg:text-6xl">
                    <StudioContent target={{ key: "page.faq", field: "hero.title", label: "Title" }}>
                      {faq.hero.title}
                    </StudioContent>
                  </h1>

                  <StudioContent
                    as="div"
                    target={{ key: "page.faq", field: "hero.description", label: "Description" }}
                    className="mx-auto max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base"
                  >
                    {faq.hero.description}
                  </StudioContent>
                </div>
              </div>

              {/* Quick links */}
              <nav aria-label="Popular help topics" className="mx-auto w-full max-w-5xl">
                <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
                  {quickLinks.map(({ href, title, text, icon: Icon, external }, index) => {
                    const inner = (
                      <>
                        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-accent">
                          <Icon className="size-5" />
                        </span>
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="text-sm font-medium text-foreground sm:text-base"><PageText id={`faq.quick.${index}.title`} label="Title">{title}</PageText></span>
                          <span className="text-xs text-muted-foreground sm:text-sm"><PageText id={`faq.quick.${index}.text`} label="Text">{text}</PageText></span>
                        </span>
                        <ArrowUpRight
                          className="absolute right-4 top-4 size-4 text-muted-foreground/60 transition-[color,transform] group-hover/quick:-translate-y-0.5 group-hover/quick:translate-x-0.5 group-hover/quick:text-accent"
                          aria-hidden="true"
                        />
                      </>
                    );
                    const className =
                      "group/quick relative flex h-full flex-col gap-3 rounded-2xl border border-border bg-surface p-4 transition-[border-color,box-shadow] hover:border-accent/50 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:flex-row sm:items-center sm:gap-4 sm:p-5";
                    return (
                      <li key={title}>
                        {external ? (
                          <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
                            {inner}
                          </a>
                        ) : (
                          <Link href={href} className={className}>
                            {inner}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <section aria-labelledby="faq-heading" className="flex flex-col gap-6">
                <h2
                  id="faq-heading"
                  className="text-center font-display text-3xl font-light tracking-tight text-foreground sm:text-4xl"
                ><PageText id="faq.list.title" label="Title">
                  Questions &amp; answers
                </PageText></h2>
                <FaqAccordion
                  items={faq.items}
                  categories={faq.categories}
                  footerNote={faq.footerNote}
                  whatsappHref={whatsappHref}
                />
              </section>

              {/* Closing CTA */}
              <section className="relative mx-auto w-full max-w-3xl overflow-hidden rounded-3xl border border-border bg-surface-subtle/60 px-6 py-10 text-center sm:px-12 sm:py-12">
                <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-accent/15 blur-3xl" />
                <div className="relative flex flex-col items-center gap-3">
                  <StudioContent
                    target={{ key: "page.faq", field: "cta.eyebrow", label: "CTA eyebrow" }}
                    className="eyebrow text-accent"
                  >
                    {faq.cta.eyebrow}
                  </StudioContent>

                  <h2 className="font-display text-3xl font-light tracking-tight text-foreground text-balance sm:text-4xl">
                    <StudioContent target={{ key: "page.faq", field: "cta.title", label: "CTA title" }}>
                      {faq.cta.title}
                    </StudioContent>
                  </h2>

                  <StudioContent
                    as="div"
                    target={{ key: "page.faq", field: "cta.description", label: "CTA description" }}
                    className="max-w-md text-sm leading-relaxed text-muted-foreground"
                  >
                    {faq.cta.description}
                  </StudioContent>

                  <div className="flex w-full max-w-xs flex-col items-center justify-center gap-3 pt-3 sm:max-w-none sm:flex-row">
                    {whatsappHref && (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-11 min-h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-8 text-xs font-medium uppercase tracking-[0.14em] text-accent-foreground shadow-soft transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-auto"
                      >
                        <WhatsAppIcon className="size-4" />
                        Chat on WhatsApp
                      </a>
                    )}

                    <Button
                        href={faq.cta.primaryCta.href}
                        variant={whatsappHref ? "outline" : "primary"}
                        size="md"
                        className="w-full sm:w-auto sm:px-8"
                      >
                      <StudioContent target={{ key: "page.faq", field: "cta.primaryCta.label", label: "Primary CTA" }}>
                        {faq.cta.primaryCta.label}
                      </StudioContent>
                    </Button>

                    <Button
                        href={faq.cta.secondaryCta.href}
                        variant="ghost"
                        size="md"
                        className="w-full sm:w-auto sm:px-8"
                      >
                      <StudioContent target={{ key: "page.faq", field: "cta.secondaryCta.label", label: "Secondary CTA" }}>
                        {faq.cta.secondaryCta.label}
                      </StudioContent>
                    </Button>
                  </div>
                </div>
              </section>
            </div>
          </Container>
        </div>
      </Shell>
    </StudioBoundary>
  );
}
