import Form from "next/form";
import Link from "next/link";
import { Mail, Phone, Search } from "lucide-react";

import { updateOrderStatusAction } from "@/app/admin/order-actions";
import { AdminSubmit } from "@/components/admin/AdminSubmit";
import { QUEUE_PAGE_SIZE, QueuePagination, queueHref, queuePage } from "@/components/admin/QueueList";
import { AdminButton, Field, Select, TextArea, TextInput, adminButtonClass } from "@/components/admin/ui/controls";
import { AdminEmptyState, AdminFieldList, AdminPageHeader, AdminSection, StatusPill, type StatusTone } from "@/components/admin/ui/primitives";
import { requireAdmin } from "@/lib/admin/auth";
import { ORDER_STATUS_LABELS, getOrderStatusOptions, isOrderStatus } from "@/lib/admin/order-status";
import { isUuid } from "@/lib/admin/paths";
import { formatPrice } from "@/lib/currency";
import { getPrisma } from "@/lib/prisma/db";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Shop orders | Control Center",
  robots: { index: false, follow: false },
};

const path = "/admin/orders";
const orderReference = (id: string) => id.slice(0, 8).toUpperCase();
const openStatuses = ["requested", "pending_payment"];
const orderStatusLabel = (status: string) => isOrderStatus(status) ? ORDER_STATUS_LABELS[status] : status;
const orderStatusTone = (status: string): StatusTone => {
  if (openStatuses.includes(status)) return "attention";
  if (status === "completed" || status === "confirmed") return "positive";
  return "neutral";
};
const dateLabel = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; status?: string; view?: string; q?: string; page?: string }>;
}) {
  await requireAdmin(path);
  const { id, q, status: statusParam, view, page: pageParam } = await searchParams;
  const rawStatus = statusParam ?? view;
  const status = rawStatus === "open" || isOrderStatus(rawStatus) ? rawStatus : "";
  const query = typeof q === "string" ? q.trim().slice(0, 200) : "";
  const page = queuePage(pageParam);
  const filters = { status, q: query, page: page > 1 ? page : undefined };
  const prisma = getPrisma();
  if (isUuid(id)) {
    const order = await prisma.orders.findUnique({
      where: { id },
      include: { order_items: { orderBy: [{ created_at: "asc" }, { id: "asc" }] } },
    });

    if (!order) {
      return <AdminEmptyState title="Order not found" action={<Link href={path} className={adminButtonClass()}>Back to shop orders</Link>} />;
    }

    const statusOptions = isOrderStatus(order.status) ? getOrderStatusOptions(order.status) : [];
    const address = [
      order.shipping_address,
      order.shipping_address_line_2,
      [order.shipping_city, order.shipping_region, order.shipping_postal_code].filter(Boolean).join(", "),
      order.shipping_country,
    ].filter(Boolean);

    return (
      <div className="grid gap-7">
        <AdminPageHeader
          title={order.customer_name || "Order details"}
          description={`Received ${dateLabel(order.created_at)}`}
          back={{ href: queueHref(path, filters), label: "Back to shop orders" }}
          actions={<StatusPill tone={orderStatusTone(order.status)}>{orderStatusLabel(order.status)}</StatusPill>}
        />

        <div className="grid items-start gap-5 lg:grid-cols-2">
          <AdminSection title="Customer & delivery" className="rounded-xl border border-border bg-surface p-4 sm:p-5">
            <AdminFieldList fields={[
              {
                label: "Email",
                value: order.customer_email ? <a href={`mailto:${order.customer_email}`} className="inline-flex items-center gap-1.5 text-accent"><Mail className="size-4 shrink-0" aria-hidden="true" /> {order.customer_email}</a> : null,
              },
              {
                label: "Phone",
                value: order.customer_phone ? <a href={`tel:${order.customer_phone.replace(/[^+\d]/g, "")}`} className="inline-flex items-center gap-1.5 text-accent"><Phone className="size-4 shrink-0" aria-hidden="true" /> {order.customer_phone}</a> : null,
              },
              { label: "Delivery address", value: address.length ? <span className="whitespace-pre-line">{address.join("\n")}</span> : null, wide: true },
              { label: "Customer note", value: order.customer_note, wide: true },
              { label: "Order reference", value: orderReference(order.id), wide: true },
            ]} />
          </AdminSection>

          <AdminSection title="Manage order" description="Contact the customer directly to agree on the total and payment." className="rounded-xl border border-border bg-surface p-4 sm:p-5">
            <form key={order.revision} action={updateOrderStatusAction} className="grid gap-4">
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="version" value={order.revision} />
              {status && <input type="hidden" name="view" value={status} />}
              {query && <input type="hidden" name="q" value={query} />}
              {page > 1 && <input type="hidden" name="page" value={page} />}
              <Field label="Status" htmlFor="order-status">
                <Select id="order-status" name="status" defaultValue={order.status}>
                  {statusOptions.length ? statusOptions.map((value) => <option value={value} key={value}>{orderStatusLabel(value)}</option>) : <option value={order.status}>{orderStatusLabel(order.status)}</option>}
                </Select>
              </Field>
              <Field label="Private note" htmlFor="order-note" hint="Only visible in the Control Center.">
                <TextArea id="order-note" name="admin_note" rows={3} defaultValue={order.admin_note ?? ""} maxLength={2000} />
              </Field>
              <div><AdminSubmit variant="primary" disabled={!statusOptions.length}>Save order</AdminSubmit></div>
            </form>
          </AdminSection>
        </div>

        <AdminSection title="Requested sets">
          <div className="rounded-xl border border-border bg-surface">
            <ul className="divide-y divide-border">
              {order.order_items.map((item) => (
                <li key={item.id} className="flex flex-wrap items-start justify-between gap-x-5 gap-y-1 px-4 py-4 sm:px-5">
                  <div className="grid gap-1">
                    <p className="text-sm font-semibold">{item.quantity} × {item.product_name}</p>
                    <p className="text-sm text-muted-foreground">{[item.selected_size_label, item.selected_length, item.product_shape, item.product_finish].filter(Boolean).join(" · ")}</p>
                  </div>
                  <p className="text-sm font-medium">{item.line_total_minor === null ? "Price requested" : formatPrice(item.line_total_minor)}</p>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap justify-between gap-2 border-t border-border px-4 py-4 text-sm font-semibold sm:px-5">
              <span>{order.total_minor === null ? "Priced sets subtotal" : "Order total"}</span>
              <span>{order.total_minor === null && order.subtotal_minor === 0 ? "Price requested" : formatPrice(order.total_minor ?? order.subtotal_minor)}</span>
            </div>
          </div>
        </AdminSection>
      </div>
    );
  }

  const prefix = /^[0-9a-f]{8}$/i.test(query) ? query.toLowerCase() : null;
  const orders = await prisma.orders.findMany({
    where: {
      ...(status ? { status: status === "open" ? { in: openStatuses } : status } : {}),
      ...(query ? {
        OR: [
          { customer_name: { contains: query, mode: "insensitive" as const } },
          { customer_email: { contains: query, mode: "insensitive" as const } },
          { customer_phone: { contains: query } },
          ...(isUuid(query) ? [{ id: query }] : []),
          ...(prefix ? [{ id: { gte: `${prefix}-0000-0000-0000-000000000000`, lte: `${prefix}-ffff-ffff-ffff-ffffffffffff` } }] : []),
        ],
      } : {}),
    },
    orderBy: [{ created_at: "desc" }, { id: "desc" }],
    skip: (page - 1) * QUEUE_PAGE_SIZE,
    take: QUEUE_PAGE_SIZE + 1,
    select: {
      id: true,
      created_at: true,
      customer_name: true,
      status: true,
      total_minor: true,
      _count: { select: { order_items: true } },
    },
  });

  const views = [
    { value: "", label: "All" },
    { value: "open", label: "To review" },
    { value: "confirmed", label: "Confirmed" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
  ];
  return (
    <div className="grid gap-5">
      <AdminPageHeader title="Shop orders" description="Review checkout requests and follow up with customers." />

      <div className="grid gap-4 rounded-xl border border-border bg-surface p-3 sm:p-4">
        <nav aria-label="Shop order status" className="flex flex-wrap gap-1.5">
          {views.map(({ value, label }) => (
            <Link key={value} href={queueHref(path, { status: value, q: query })} aria-current={status === value ? "page" : undefined}
              className={cn("inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium", status === value ? "bg-accent-subtle text-foreground" : "text-muted-foreground hover:bg-surface-subtle")}>
              {label}
            </Link>
          ))}
        </nav>

        <Form action={path} className="flex gap-2" key={`${status}/${query}`}>
          {status && <input type="hidden" name="status" value={status} />}
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <TextInput type="search" name="q" aria-label="Search shop orders" placeholder="Customer or order reference" defaultValue={query} className="pl-9" />
          </div>
          <AdminButton type="submit" size="sm">Search</AdminButton>
          {query && <Link href={queueHref(path, { status })} className={adminButtonClass("ghost", "sm")}>Clear</Link>}
        </Form>
      </div>

      {orders.length === 0 ? (
        <AdminEmptyState
          title={status || query ? "No matching orders" : "No shop orders yet"}
          description={status || query ? "Choose another status or try a different search." : "Requests sent through checkout will appear here."}
        />
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {orders.slice(0, QUEUE_PAGE_SIZE).map((order) => (
            <li key={order.id}>
              <Link href={queueHref(path, { id: order.id, ...filters })} className="group grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 p-4 hover:bg-surface-subtle/50 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center sm:gap-5">
                <span className="grid min-w-0 gap-1">
                  <span className="truncate text-sm font-semibold group-hover:text-accent">{order.customer_name || "Shop order"}</span>
                  <span className="text-sm text-muted-foreground">{orderReference(order.id)} · {dateLabel(order.created_at)} · {order._count.order_items} {order._count.order_items === 1 ? "item" : "items"}</span>
                </span>
                <StatusPill tone={orderStatusTone(order.status)}>{orderStatusLabel(order.status)}</StatusPill>
                <span className="text-sm font-medium sm:text-right">{order.total_minor === null ? "Price requested" : formatPrice(order.total_minor)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <QueuePagination page={page} next={orders.length > QUEUE_PAGE_SIZE} href={(nextPage) => queueHref(path, { status, q: query, page: nextPage > 1 ? nextPage : undefined })} />
    </div>
  );
}
