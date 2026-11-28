import type { Metadata } from "next";

import { requireAdmin } from "@/lib/admin/auth";
import {
  CUSTOM_ORDER_STATUSES,
  CUSTOM_ORDER_STATUS_LABELS,
  isCustomOrderStatus,
} from "@/lib/admin/lifecycle";
import { getPrisma } from "@/lib/prisma/db";
import { AdminQueue, QUEUE_PAGE_SIZE, queuePage, type QueueItem } from "@/components/admin/QueueList";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Custom Orders — Studio Control Center",
  robots: { index: false, follow: false },
};

const shortDate = (value: Date) =>
  value.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" });

export default async function AdminCustomOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireAdmin("/admin/custom-orders");
  const { q, status, page: pageParam } = await searchParams;
  const page = queuePage(pageParam);
  const query = typeof q === "string" ? q.trim().slice(0, 200) : "";
  const statusFilter = isCustomOrderStatus(status) ? status : undefined;

  const requests = await getPrisma().custom_order_requests.findMany({
    where: {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" as const } },
              { email: { contains: query, mode: "insensitive" as const } },
              { instagram: { contains: query, mode: "insensitive" as const } },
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
      email: true,
      instagram: true,
      shape: true,
      length: true,
      status: true,
      created_at: true,
      _count: { select: { custom_order_attachments: true } },
    },
  });

  const items: QueueItem[] = requests.slice(0, QUEUE_PAGE_SIZE).map((request) => {
    const label =
      CUSTOM_ORDER_STATUS_LABELS[request.status as keyof typeof CUSTOM_ORDER_STATUS_LABELS] ??
      request.status;

    return {
      id: request.id,
      href: `/admin/custom-orders/${request.id}`,
      title: request.name,
      subtitle: [
        request.shape,
        request.length,
        request.instagram ? `@${request.instagram}` : request.email,
      ]
        .filter(Boolean)
        .join(" · "),
      meta: [
        shortDate(request.created_at),
        request._count.custom_order_attachments > 0
          ? `${request._count.custom_order_attachments} file${request._count.custom_order_attachments === 1 ? "" : "s"}`
          : null,
      ]
        .filter(Boolean)
        .join(" · "),
      status: {
        label,
        tone: request.status === "pending_review" ? "attention" : "neutral",
      },
    };
  });

  return (
    <AdminQueue
      title="Custom orders"
      description="Review customer design briefs, reference photos, and notes."
      items={items}
      searchAction="/admin/custom-orders"
      query={query}
      searchPlaceholder="Search by name, email or Instagram"
      page={page}
      next={requests.length > QUEUE_PAGE_SIZE}
      status={statusFilter ?? ""}
      statuses={CUSTOM_ORDER_STATUSES.map((value) => ({
        value,
        label: CUSTOM_ORDER_STATUS_LABELS[value],
      }))}
      emptyTitle={query || statusFilter ? "No requests match" : "No custom orders yet"}
      emptyDescription={
        query || statusFilter
          ? "Try a different search, or reset the filters."
          : "Requests submitted through the custom order form appear here."
      }
    />
  );
}
