import Link from "next/link";
import { FileText, Image, Pencil, Settings } from "lucide-react";

import { requireAdmin } from "@/lib/admin/auth";
import { getSiteContent } from "@/lib/site-content";
import { POLICY_SLUGS } from "@/lib/site-content-schema";
import { AdminPageHeader, AdminSection, AdminSegmentedNav } from "@/components/admin/ui/primitives";
import { StoreSettingsForm } from "@/components/admin/StoreSettingsForm";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Website & settings | Control Center",
  robots: { index: false, follow: false },
};

export default async function AdminContentPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdmin("/admin/content");
  const { tab } = await searchParams;
  const showSettings = tab === "settings";
  const content = await getSiteContent();

  return (
    <div className="grid gap-6">
      <AdminPageHeader title="Website & settings" description="Edit what customers see and how they contact you." />
      <AdminSegmentedNav items={[
        { label: "Website pages", href: "/admin/content", active: !showSettings },
        { label: "Business settings", href: "/admin/content?tab=settings", active: showSettings },
      ]} />

      {showSettings ? (
        <StoreSettingsForm values={{
          ...content.identity,
          ...content.contact,
          addressLines: content.contact.addressLines.join("\n"),
          socials: content.socials,
        }} />
      ) : (
        <>
          <AdminSection title="Edit a page" description="Open a page to change its text and photos in Studio Mode.">
            <div className="grid gap-3 sm:grid-cols-2">
              <StudioLink href="/?studio=1" title="Homepage" detail="Photos, collections, and homepage sections" icon={Image} />
              <StudioLink href="/faq?studio=1" title="FAQ" detail="Customer questions and answers" icon={FileText} />
            </div>
          </AdminSection>
          <AdminSection title="Store policies">
            <div className="grid gap-3 sm:grid-cols-2">
              {POLICY_SLUGS.map((slug) => (
                <StudioLink key={slug} href={`/${slug}?studio=1`} title={content.policies[slug]?.title ?? slug} icon={FileText} />
              ))}
            </div>
          </AdminSection>
          <AdminSection title="Site-wide links and information">
            <div className="grid gap-3 sm:grid-cols-2">
              <StudioLink href="/?studio=1" title="Menu, footer & announcement" detail="Select these areas in Studio Mode." icon={Pencil} />
              <StudioLink href="/admin/content?tab=settings" title="Business settings" detail="Studio name, contact details, and social links" icon={Settings} />
            </div>
          </AdminSection>
        </>
      )}
    </div>
  );
}

function StudioLink({
  href,
  title,
  detail,
  icon: Icon,
}: {
  href: string;
  title: string;
  detail?: string;
  icon: typeof FileText;
}) {
  return (
    <Link href={href} className="group flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface p-4 hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-accent">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-subtle text-accent">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="grid gap-0.5">
        <span className="text-sm font-semibold text-foreground group-hover:text-accent">{title}</span>
        {detail && <span className="text-sm text-muted-foreground">{detail}</span>}
      </span>
    </Link>
  );
}
