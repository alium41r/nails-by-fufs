import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Search } from "lucide-react";

import { FilterChips } from "@/components/admin/orders/FilterChips";
import { orderStatusLabel, orderStatusTone } from "@/components/admin/orders/status";
import { QUEUE_PAGE_SIZE, QueuePagination, queueHref, queuePage } from "@/components/admin/QueueList";
import { AdminButton, TextInput, adminButtonClass } from "@/components/admin/ui/controls";
import { AdminEmptyState, AdminPageHeader, StatusPill } from "@/components/admin/ui/primitives";
import { requireAdmin } from "@/lib/admin/auth";
import { timeAgo } from "@/lib/admin/human-time";
import { isUuid } from "@/lib/admin/paths";
import { formatPrice } from "@/lib/currency";
import { ACTIVE_ORDER_STATUSES, NEW_ORDER_STATUSES, type OrderStatus } from "@/lib/order-status";
import { getPrisma } from "@/lib/prisma/db";
import { shortReference } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Orders | Studio",
  robots: { index: false, follow: false },
};

const path = "/admin/orders";

const VIEWS: Record<string, { label: string; statuses: readonly OrderStatus[] | null }> = {
  "": { label: "All", statuses: null },
  new: { label: "New", statuses: NEW_ORDER_STATUSES },
  active: { label: "Active", statuses: ACTIVE_ORDER_STATUSES },
  delivered: { label: "Delivered", statuses: ["completed"] },
  cancelled: { label: "Cancelled", statuses: ["cancelled"] },
};
const CHIP_ORDER = ["new", "active", "delivered", "cancelled", ""];

/** Older links used `?status=open` / `?status=confirmed`; map them onto the new chips. */
function viewFrom(value: string | undefined): string {
  if (!value) return "";
  if (value in VIEWS) return value;
  if (value === "open" || value === "requested" || value === "pending_payment") return "new";
  if (value === "confirmed" || value === "in_progress" || value === "shipped") return "active";
  if (value === "completed") return "delivered";
  return "";
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; status?: string; view?: string; q?: string; page?: string }>;
}) {
  await requireAdmin(path);
  const { id, q, status, view: viewParam, page: pageParam } = await searchParams;
  // Old detail links were `/admin/orders?id=…`.
  if (isUuid(id)) redirect(`${path}/${id}`);

  const view = viewFrom(viewParam ?? status);
  const query = typeof q === "string" ? q.trim().slice(0, 200) : "";
  const page = queuePage(pageParam);
  const statuses = VIEWS[view].statuses;

  const prefix = /^#?[0-9a-f]{8}$/i.test(query) ? query.replace("#", "").toLowerCase() : null;
  const prisma = getPrisma();
  const [orders, grouped] = await Promise.all([
    prisma.orders.findMany({
      where: {
        ...(statuses ? { status: { in: [...statuses] } } : {}),
        ...(query
          ? {
              OR: [
                { customer_name: { contains: query, mode: "insensitive" as const } },
                { customer_email: { contains: query, mode: "insensitive" as const } },
                { customer_phone: { contains: query.replace(/[^\d+]/g, "") || query } },
                { shipping_city: { contains: query, mode: "insensitive" as const } },
                ...(prefix
                  ? [{ id: { gte: `${prefix}-0000-0000-0000-000000000000`, lte: `${prefix}-ffff-ffff-ffff-ffffffffffff` } }]
                  : []),
              ],
            }
          : {}),
      },
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      skip: (page - 1) * QUEUE_PAGE_SIZE,
      take: QUEUE_PAGE_SIZE + 1,
      select: {
        id: true,
        created_at: true,
        customer_name: true,
        shipping_city: true,
        status: true,
        total_minor: true,
        subtotal_minor: true,
        order_items: { select: { quantity: true } },
      },
    }),
    prisma.orders.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const countFor = (key: string) => {
    const list = VIEWS[key].statuses;
    return grouped
      .filter((row) => !list || (list as readonly string[]).includes(row.status))
      .reduce((sum, row) => sum + row._count._all, 0);
  };
  const now = new Date();

  return (
    <div className="grid gap-5">
      <AdminPageHeader title="Orders" description="Every order from the shop. Tap one to confirm it, mark it made or send it." />

      <div className="grid gap-3">
        <FilterChips
          label="Show orders"
          items={CHIP_ORDER.map((key) => ({
            label: VIEWS[key].label,
            href: queueHref(path, { view: key, q: query }),
            active: view === key,
            count: key === "new" || key === "active" ? countFor(key) : undefined,
          }))}
        />

        <Form action={path} className="flex gap-2" key={`${view}/${query}`}>
          {view && <input type="hidden" name="view" value={view} />}
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <TextInput
              type="search"
              name="q"
              aria-label="Search orders"
              placeholder="Name, phone, city or order number"
              defaultValue={query}
              className="h-11 rounded-full pl-9"
            />
          </div>
          <AdminButton type="submit" className="rounded-full">Search</AdminButton>
          {query && <Link href={queueHref(path, { view })} className={adminButtonClass("ghost")}>Clear</Link>}
        </Form>
      </div>

      {orders.length === 0 ? (
        <AdminEmptyState
          title={query ? "No orders match that search" : view === "new" ? "No new orders — all caught up ✨" : view ? `No ${VIEWS[view].label.toLowerCase()} orders` : "No orders yet"}
          description={query ? "Try a name, a phone number or the 8-letter order number." : view ? undefined : "Orders placed on the shop will appear here."}
        />
      ) : (
        <ul className="grid gap-2">
          {orders.slice(0, QUEUE_PAGE_SIZE).map((order) => {
            const items = order.order_items.reduce((sum, item) => sum + item.quantity, 0);
            const total = order.total_minor ?? (order.subtotal_minor > 0 ? order.subtotal_minor : null);
            return (
              <li key={order.id}>
                <Link
                  href={`${path}/${order.id}`}
                  className="group flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-accent/50 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span className="grid min-w-0 flex-1 gap-1">
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="truncate text-[15px] font-semibold text-foreground group-hover:text-accent">
                        {order.customer_name || "Customer"}
                      </span>
                      <StatusPill tone={orderStatusTone(order.status)}>{orderStatusLabel(order.status)}</StatusPill>
                    </span>
                    <span className="truncate text-sm text-muted-foreground">
                      {[
                        `#${shortReference(order.id)}`,
                        order.shipping_city,
                        `${items} ${items === 1 ? "set" : "sets"}`,
                        total === null ? "Price to confirm" : formatPrice(total),
                      ].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-xs text-muted-foreground">{timeAgo(order.created_at, now)}</span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <QueuePagination
        page={page}
        next={orders.length > QUEUE_PAGE_SIZE}
        href={(nextPage) => queueHref(path, { view, q: query, page: nextPage > 1 ? nextPage : undefined })}
      />
    </div>
  );
}
