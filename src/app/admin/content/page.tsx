import Link from "next/link";
import { ArrowUpRight, CalendarClock, CircleHelp, FileText, Home } from "lucide-react";

import { StoreSettingsForm } from "@/components/admin/StoreSettingsForm";
import { AdminPageHeader } from "@/components/admin/ui/primitives";
import { requireAdmin } from "@/lib/admin/auth";
import { getSiteContent } from "@/lib/site-content";
import { POLICY_SLUGS } from "@/lib/site-content-schema";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Website & settings | Studio",
  robots: { index: false, follow: false },
};

const PAGES = [
  { href: "/?studio=1", title: "Homepage", detail: "Your big photo, welcome words, gallery and the sets you show first.", icon: Home },
  { href: "/faq?studio=1", title: "Questions & answers", detail: "The things customers often ask before ordering.", icon: CircleHelp },
];

export default async function AdminContentPage() {
  await requireAdmin("/admin/content");
  const content = await getSiteContent();

  return (
    <div className="grid gap-8">
      <AdminPageHeader title="Website & settings" description="Change what customers see, and how they reach and pay you." />

      <section className="grid gap-3" aria-labelledby="edit-pages">
        <div className="grid gap-0.5">
          <h2 id="edit-pages" className="text-lg font-semibold">Edit your pages</h2>
          <p className="text-sm text-muted-foreground">Opens the page itself. Tap any words or photo to change them, then save.</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {PAGES.map(({ href, title, detail, icon: Icon }) => (
            <li key={href}>
              <PageCard href={href} title={title} detail={detail} icon={Icon} />
            </li>
          ))}
          <li>
            <PageCard
              href="/admin/appointments/availability"
              title="Opening hours"
              detail="Which days and times customers can book you."
              icon={CalendarClock}
              internal
            />
          </li>
        </ul>
        <details className="group rounded-2xl border border-border bg-surface px-4 py-3">
          <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between text-sm font-medium">
            Shop policies (delivery, returns, privacy, terms)
            <span aria-hidden="true" className="text-muted-foreground transition-transform group-open:rotate-180">⌄</span>
          </summary>
          <ul className="grid gap-1 pt-2 sm:grid-cols-2">
            {POLICY_SLUGS.map((slug) => (
              <li key={slug}>
                <Link href={`/${slug}?studio=1`} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm text-foreground hover:bg-surface-subtle hover:text-accent">
                  <FileText className="size-4 text-muted-foreground" aria-hidden="true" />
                  {content.policies[slug]?.title ?? slug}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section id="settings" className="grid scroll-mt-20 gap-3" aria-labelledby="settings-heading">
        <h2 id="settings-heading" className="text-lg font-semibold">Settings</h2>
        <StoreSettingsForm
          values={{
            name: content.identity.name,
            tagline: content.identity.tagline,
            metaTitle: content.identity.metaTitle,
            metaDescription: content.identity.metaDescription,
            email: content.contact.email,
            phone: content.contact.phone,
            whatsapp: content.contact.whatsapp,
            instagram: content.contact.instagram,
            address: content.contact.addressLines.join("\n"),
            paymentInstructions: content.payment.instructions,
            announcementOn: content.announcement.enabled,
            announcementText: content.announcement.text,
            announcementHref: content.announcement.href,
            socials: content.socials.map((social) => ({ key: social.key, label: social.label, href: social.href, enabled: social.enabled })),
          }}
        />
      </section>
    </div>
  );
}

function PageCard({
  href,
  title,
  detail,
  icon: Icon,
  internal = false,
}: {
  href: string;
  title: string;
  detail: string;
  icon: typeof FileText;
  internal?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group flex h-full min-w-0 items-start gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-subtle text-accent">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-[15px] font-semibold text-foreground group-hover:text-accent">{title}</span>
        <span className="text-sm leading-snug text-muted-foreground">{detail}</span>
      </span>
      {!internal && <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
    </Link>
  );
}
