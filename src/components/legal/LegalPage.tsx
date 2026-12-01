import React from "react";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";

import { Container } from "@/components/layout/Container";
import { Shell } from "@/components/layout/Shell";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { StudioContent } from "@/components/studio/StudioContent";
import { getSiteContent } from "@/lib/site-content";
import type { SiteContact, SiteIdentity } from "@/lib/site-content-schema";

/**
 * Shared presentation for the public policy pages (privacy, returns, shipping,
 * terms) so they all match the storefront's visual language and stay consistent.
 *
 * Copy lives with each page; this component only renders structure, the
 * "last updated" line, the section index and the confirmed business details.
 */

export interface LegalSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

function SectionIndexList({ sections }: { sections: LegalSection[] }) {
  return (
    <ol className="flex flex-col gap-0.5 text-sm">
      {sections.map((section, index) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className="flex gap-3 rounded-xl px-3 py-2 text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="w-5 shrink-0 text-xs leading-5 text-muted-foreground/70">{index + 1}.</span>
            <span>{section.heading}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}

/**
 * "On this page": a sticky sidebar on desktop, a tap-to-open list on phones so
 * the policy itself starts on the first screen.
 */
function SectionIndex({ sections, variant }: { sections: LegalSection[]; variant: "mobile" | "desktop" }) {
  if (sections.length === 0) return null;

  if (variant === "mobile") {
    return (
      <details className="group/toc rounded-2xl border border-border bg-surface lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
          On this page
          <span aria-hidden="true" className="text-lg leading-none text-muted-foreground transition-transform group-open/toc:rotate-45">
            +
          </span>
        </summary>
        <nav aria-label="On this page" className="px-1 pb-3">
          <SectionIndexList sections={sections} />
        </nav>
      </details>
    );
  }

  return (
    <nav aria-label="On this page" className="sticky top-28 hidden flex-col gap-3 lg:flex">
      <span className="eyebrow px-3 text-accent">On this page</span>
      <SectionIndexList sections={sections} />
    </nav>
  );
}

/**
 * Confirmed business details, rendered from owner-managed settings.
 *
 * The values used to come from `@/config/business`; they are now the
 * `site.contact` and `site.identity` content documents, so the owner can correct
 * a phone number without a deploy. The *layout* of the block and the fact that it
 * appears on every policy page remain code.
 */
export function BusinessContactBlock({
  identity,
  contact,
}: {
  identity: SiteIdentity;
  contact: SiteContact;
}) {
  const rows = [
    { label: "Email", value: contact.email },
    { label: "Phone", value: contact.phone },
    { label: "Address", value: contact.addressLines.join(", ") },
    { label: "Country", value: contact.country },
  ];
  const emailHref = `mailto:${contact.email}`;
  const phoneHref = `tel:${contact.phone.replace(/[^\d+]/g, "")}`;

  return (
    <section
      aria-labelledby="business-details-heading"
      className="flex flex-col gap-5 rounded-2xl border border-border bg-surface-subtle/50 p-6 sm:p-8"
    >
      <div className="flex flex-col gap-1">
        <span className="eyebrow text-accent">Business information</span>
        <h2
          id="business-details-heading"
          className="font-display font-light text-2xl text-foreground"
        >
          {identity.name}
        </h2>
      </div>

      <dl className="flex flex-col gap-3 text-xs sm:text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex flex-col sm:flex-row sm:gap-3">
            <dt className="text-muted-foreground sm:w-32 shrink-0">{row.label}</dt>
            <dd className="text-foreground font-sans">{row.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs sm:text-sm">
        <a
          href={emailHref}
          className="inline-flex items-center gap-1.5 text-accent hover:underline font-medium"
        >
          <Mail className="h-3.5 w-3.5" />
          <span>{contact.email}</span>
        </a>
        <a
          href={phoneHref}
          className="inline-flex items-center gap-1.5 text-accent hover:underline font-medium"
        >
          <Phone className="h-3.5 w-3.5" />
          <span>{contact.phone}</span>
        </a>
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 text-accent" />
          <span>{contact.addressLines.join(", ")}</span>
        </span>
      </div>

      <Link
        href="/contact"
        className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-full text-sm text-accent hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span>Contact the studio</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </section>
  );
}

export interface LegalPageProps {
  /** The `site_content` key behind this page, so Studio Mode can edit it. */
  contentKey: string;
  eyebrow: string;
  title: string;
  description: string;
  intro?: string[];
  sections: LegalSection[];
  /** Published "last updated" date, shown under the title. */
  lastUpdated?: string;
}

export async function LegalPage({
  contentKey,
  eyebrow,
  title,
  description,
  intro,
  sections,
  lastUpdated,
}: LegalPageProps) {
  const { identity, contact } = await getSiteContent();

  return (
    <Shell>
      <div className="bg-background pb-16 pt-4 sm:pb-24 sm:pt-8">
        <Container size="wide">
          <div className="flex flex-col gap-8 sm:gap-12">
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: title }]} />

            <header className="mx-auto flex w-full max-w-3xl flex-col gap-3 lg:mx-0 lg:ml-[calc(16rem+4rem)]">
              <StudioContent
                target={{ key: contentKey, field: "eyebrow", label: "Eyebrow" }}
                className="eyebrow text-accent"
              >
                {eyebrow}
              </StudioContent>
              <h1 className="font-display text-4xl font-light tracking-tight text-foreground text-balance sm:text-5xl">
                <StudioContent target={{ key: contentKey, field: "title", label: "Title" }}>
                  {title}
                </StudioContent>
              </h1>
              <StudioContent
                as="div"
                target={{ key: contentKey, field: "description", label: "Description" }}
                className="max-w-xl text-base leading-relaxed text-muted-foreground"
              >
                {description}
              </StudioContent>
              {lastUpdated && <p className="pt-1 text-xs text-muted-foreground">Last updated {lastUpdated}</p>}
            </header>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
              <aside className="hidden lg:block">
                <SectionIndex sections={sections} variant="desktop" />
              </aside>

              <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 lg:mx-0">
                <SectionIndex sections={sections} variant="mobile" />

                {intro && intro.length > 0 && (
                  <div className="flex flex-col gap-4 text-[15px] leading-7 text-foreground/85 sm:text-base sm:leading-8">
                    {intro.map((paragraph, index) => (
                      <p key={`intro-${index}`}>{paragraph}</p>
                    ))}
                  </div>
                )}

                <div className="flex flex-col gap-10 sm:gap-12">
                  {sections.map((section, index) => (
                    <section
                      key={section.id}
                      id={section.id}
                      aria-labelledby={`${section.id}-heading`}
                      className="flex scroll-mt-28 flex-col gap-4"
                    >
                      <h2
                        id={`${section.id}-heading`}
                        className="font-display text-2xl font-normal tracking-tight text-foreground text-balance sm:text-3xl"
                      >
                        <StudioContent
                          target={{
                            key: contentKey,
                            field: `sections.${index}.heading`,
                            label: `Section ${index + 1}`,
                          }}
                        >
                          {section.heading}
                        </StudioContent>
                      </h2>

                      {section.paragraphs?.map((paragraph, paragraphIndex) => (
                        <StudioContent
                          // Keyed by position, not by the string: an owner may
                          // legitimately repeat a line (or two sections may share
                          // one), and keying on content produced duplicate-key
                          // warnings the moment that happened.
                          key={`${section.id}-p-${paragraphIndex}`}
                          as="div"
                          target={{
                            key: contentKey,
                            field: `sections.${index}.paragraphs.${paragraphIndex}`,
                            label: `Paragraph ${paragraphIndex + 1}`,
                          }}
                          className="text-[15px] leading-7 text-foreground/85 sm:text-base sm:leading-8"
                        >
                          {paragraph}
                        </StudioContent>
                      ))}

                      {section.bullets && section.bullets.length > 0 && (
                        <ul className="flex flex-col gap-2.5 text-[15px] leading-7 text-foreground/85 sm:text-base">
                          {section.bullets.map((bullet, bulletIndex) => (
                            <li key={`${section.id}-b-${bulletIndex}`} className="flex gap-3">
                              <span aria-hidden="true" className="mt-3 size-1.5 shrink-0 rounded-full bg-accent" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>

                <BusinessContactBlock identity={identity} contact={contact} />
              </div>
            </div>
          </div>
        </Container>
      </div>
    </Shell>
  );
}
