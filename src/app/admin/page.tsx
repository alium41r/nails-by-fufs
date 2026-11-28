import Link from "next/link";
import type { Metadata } from "next";
import { CalendarDays, Camera, CircleCheck, ClipboardList, PackagePlus, Pencil, Receipt, Sparkles } from "lucide-react";

import { requireAdmin } from "@/lib/admin/auth";
import { getPrisma } from "@/lib/prisma/db";
import { getSiteBasics } from "@/lib/site-content";
import { AdminPageHeader, AdminSection, StatusPill } from "@/components/admin/ui/primitives";
import { adminButtonClass } from "@/components/admin/ui/controls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Overview | Control Center",
  robots: { index: false, follow: false },
};

export default async function AdminOverviewPage() {
  await requireAdmin();
  const prisma = getPrisma();

  const [{ identity }, shopOrders, customOrders, appointments, products, photoRows] = await Promise.all([
    getSiteBasics(),
    prisma.orders.count({ where: { status: { in: ["requested", "pending_payment"] } } }),
    prisma.custom_order_requests.count({ where: { status: "pending_review" } }),
    prisma.appointment_requests.count({ where: { status: "pending_review" } }),
    prisma.products.findMany({
      where: { archived_at: null, is_active: true },
      select: { id: true, price_minor: true, collections: { select: { is_active: true, archived_at: true } } },
    }),
    prisma.product_images.groupBy({ by: ["product_id"] }),
  ]);

  const withPhoto = new Set(photoRows.map((row) => row.product_id));
  const live = products.filter(({ collections }) => collections?.is_active && !collections.archived_at);
  const shopChecks = [
    { title: "Products needing studio photos", count: live.filter((row) => !withPhoto.has(row.id)).length, href: "/admin/catalogue?tab=media&filter=published&missing=photo" },
    { title: "Products without prices", count: live.filter((row) => row.price_minor === null).length, href: "/admin/catalogue?tab=media&filter=published&missing=price" },
    { title: "Products hidden by collection settings", count: products.length - live.length, href: "/admin/catalogue?tab=media&filter=published&missing=visibility" },
  ].filter(({ count }) => count > 0);

  const inbox = [
    { title: "Shop orders", count: shopOrders, description: "Review orders and price requests.", href: "/admin/orders?status=open", icon: Receipt },
    { title: "Custom orders", count: customOrders, description: "Review new design requests.", href: "/admin/custom-orders?status=pending_review", icon: Sparkles },
    { title: "Appointments", count: appointments, description: "Respond to new booking requests.", href: "/admin/appointments?status=pending_review", icon: CalendarDays },
  ];

  const tasks = [
    { title: "Add a product", href: "/admin/products/new", description: "Create a draft for a new nail set.", icon: PackagePlus },
    { title: "Check product photos", href: "/admin/catalogue?tab=media&missing=photo", description: "Find sets that still need photos.", icon: Camera },
    { title: "Edit the website", href: "/admin/content", description: "Update pages, photos, and contact details.", icon: Pencil },
  ];

  return (
    <div className="grid gap-8">
      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-7">
        <p className="mb-2 text-sm font-medium text-accent">{identity.name}</p>
        <AdminPageHeader
          title="Overview"
          description="Review customer requests and keep your storefront up to date."
          actions={<Link href="/admin/products/new" className={adminButtonClass("primary")}>Add product</Link>}
        />
      </div>

      <AdminSection title="Inbox" description="Start with the requests waiting for a reply.">
        <div className="grid gap-3 sm:grid-cols-3">
          {inbox.map(({ title, count, description, href, icon: Icon }) => (
            <Link key={title} href={href} className="group flex min-h-32 flex-col rounded-xl border border-border bg-surface p-4 hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-accent sm:p-5">
              <span className="flex items-center justify-between gap-2">
                <span className="grid size-9 place-items-center rounded-lg bg-accent-subtle text-accent">
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                <StatusPill tone={count > 0 ? "attention" : "neutral"}>{count > 0 ? `${count} to review` : "Up to date"}</StatusPill>
              </span>
              <span className="mt-4 text-base font-semibold text-foreground group-hover:text-accent">{title}</span>
              <span className="mt-1 text-sm text-muted-foreground">{description}</span>
            </Link>
          ))}
        </div>
      </AdminSection>

      <div className="grid gap-8 lg:grid-cols-2">
        <AdminSection title="Storefront checks">
          <div className="divide-y divide-border rounded-xl border border-border bg-surface">
            {shopChecks.length ? shopChecks.map(({ title, count, href }) => (
              <Link key={title} href={href} className="flex min-h-14 items-center justify-between gap-3 px-4 text-sm font-medium hover:text-accent sm:px-5">
                <span>{title}</span>
                <StatusPill tone="attention">{count}</StatusPill>
              </Link>
            )) : (
              <p className="flex items-center gap-3 p-5 text-sm text-muted-foreground">
                <CircleCheck className="size-5 shrink-0 text-emerald-600" aria-hidden="true" />
                Your current catalogue checks are clear.
              </p>
            )}
          </div>
        </AdminSection>

        <AdminSection title="Quick actions">
          <div className="divide-y divide-border rounded-xl border border-border bg-surface">
            {tasks.map(({ title, description, href, icon: Icon }) => (
              <Link key={title} href={href} className="group flex items-center gap-3 p-4 sm:px-5">
                <Icon className="size-[18px] shrink-0 text-accent" aria-hidden="true" />
                <span className="grid gap-0.5">
                  <span className="text-sm font-semibold group-hover:text-accent">{title}</span>
                  <span className="text-sm text-muted-foreground">{description}</span>
                </span>
              </Link>
            ))}
          </div>
        </AdminSection>
      </div>

      <Link href="/admin/orders" className="inline-flex w-fit items-center gap-2 text-sm font-medium text-muted-foreground hover:text-accent">
        <ClipboardList className="size-4" aria-hidden="true" /> View order history
      </Link>
    </div>
  );
}
