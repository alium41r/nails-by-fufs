import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ChevronRight, ImageIcon, Search } from "lucide-react";

import { FilterChips } from "@/components/admin/orders/FilterChips";
import { customStatusLabel, customStatusTone } from "@/components/admin/orders/status";
import { QUEUE_PAGE_SIZE, QueuePagination, queueHref, queuePage } from "@/components/admin/QueueList";
import { AdminButton, TextInput, adminButtonClass } from "@/components/admin/ui/controls";
import { AdminEmptyState, AdminPageHeader, StatusPill } from "@/components/admin/ui/primitives";
import { AVAILABLE_LENGTHS, AVAILABLE_SHAPES } from "@/data/custom-order";
import { requireAdmin } from "@/lib/admin/auth";
import { daysUntil, timeAgo } from "@/lib/admin/human-time";
import { CUSTOM_ORDER_STATUSES, isCustomOrderStatus, parseNeededBy } from "@/lib/admin/lifecycle";
import { studioNow } from "@/lib/booking";
import { getPrisma } from "@/lib/prisma/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Custom requests | Studio",
  robots: { index: false, follow: false },
};

const path = "/admin/custom-orders";
const shapeName = (id: string) => AVAILABLE_SHAPES.find((shape) => shape.id === id)?.name ?? id;
const lengthName = (id: string) => AVAILABLE_LENGTHS.find((length) => length.id === id)?.name ?? id;

export default async function AdminCustomOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireAdmin(path);
  const { q, status, page: pageParam } = await searchParams;
  const page = queuePage(pageParam);
  const query = typeof q === "string" ? q.trim().slice(0, 200) : "";
  const statusFilter = isCustomOrderStatus(status) ? status : "";

  const prisma = getPrisma();
  const [requests, grouped] = await Promise.all([
    prisma.custom_order_requests.findMany({
      where: {
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(query
          ? {
              OR: [
                { name: { contains: query, mode: "insensitive" as const } },
                { email: { contains: query, mode: "insensitive" as const } },
                { instagram: { contains: query.replace(/^@/, ""), mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      skip: (page - 1) * QUEUE_PAGE_SIZE,
      take: QUEUE_PAGE_SIZE + 1,
      select: {
        id: true,
        name: true,
        instagram: true,
        email: true,
        shape: true,
        length: true,
        status: true,
        event_date: true,
        created_at: true,
        _count: { select: { custom_order_attachments: true } },
      },
    }),
    prisma.custom_order_requests.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const now = new Date();
  const today = studioNow(now).date;
  const count = (value: string) => grouped.find((row) => row.status === value)?._count._all ?? 0;
  const chips = [...CUSTOM_ORDER_STATUSES.map((value) => ({ value, label: customStatusLabel(value) })), { value: "", label: "All" }];

  return (
    <div className="grid gap-5">
      <AdminPageHeader title="Custom requests" description="Ideas customers have sent for a set made just for them." />

      <div className="grid gap-3">
        <FilterChips
          label="Show requests"
          items={chips.map(({ value, label }) => ({
            label,
            href: queueHref(path, { status: value, q: query }),
            active: statusFilter === value,
            count: value === "pending_review" || value === "in_review" ? count(value) : undefined,
          }))}
        />
        <Form action={path} className="flex gap-2" key={`${statusFilter}/${query}`}>
          {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <TextInput type="search" name="q" defaultValue={query} placeholder="Name, email or Instagram" aria-label="Search custom requests" className="h-11 rounded-full pl-9" />
          </div>
          <AdminButton type="submit" className="rounded-full">Search</AdminButton>
          {query && <Link href={queueHref(path, { status: statusFilter })} className={adminButtonClass("ghost")}>Clear</Link>}
        </Form>
      </div>

      {requests.length === 0 ? (
        <AdminEmptyState
          title={query ? "No requests match that search" : statusFilter === "pending_review" ? "No new requests — all caught up ✨" : statusFilter ? `No ${customStatusLabel(statusFilter).toLowerCase()} requests` : "No custom requests yet"}
          description={query || statusFilter ? undefined : "Requests sent from the custom set form will appear here."}
        />
      ) : (
        <ul className="grid gap-2">
          {requests.slice(0, QUEUE_PAGE_SIZE).map((request) => {
            const due = parseNeededBy(request.event_date);
            const soon = due !== null && daysUntil(due, today) >= 0 && daysUntil(due, today) <= 14 && request.status !== "declined";
            return (
              <li key={request.id}>
                <Link
                  href={`${path}/${request.id}`}
                  className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-accent/50 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="grid min-w-0 flex-1 gap-1">
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate text-[15px] font-semibold group-hover:text-accent">{request.name}</span>
                      <StatusPill tone={customStatusTone(request.status)}>{customStatusLabel(request.status)}</StatusPill>
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                      <span>{shapeName(request.shape)}, {lengthName(request.length).toLowerCase()}</span>
                      {request._count.custom_order_attachments > 0 && (
                        <span className="inline-flex items-center gap-1"><ImageIcon className="size-3.5" aria-hidden="true" />{request._count.custom_order_attachments}</span>
                      )}
                      {request.event_date && (
                        <span className={soon ? "rounded-full bg-warning-subtle px-2 text-xs font-semibold text-warning" : ""}>
                          Needed by {request.event_date}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(request.created_at, now)}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <QueuePagination
        page={page}
        next={requests.length > QUEUE_PAGE_SIZE}
        href={(nextPage) => queueHref(path, { status: statusFilter, q: query, page: nextPage > 1 ? nextPage : undefined })}
      />
    </div>
  );
}
