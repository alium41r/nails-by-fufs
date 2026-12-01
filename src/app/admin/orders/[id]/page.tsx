import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink, MapPin, Ruler } from "lucide-react";

import { moveOrderAction, saveOrderNoteAction } from "@/app/admin/order-actions";
import { ContactActions } from "@/components/admin/orders/ContactActions";
import { MessageMenu, WhatsAppButton } from "@/components/admin/orders/MessageMenu";
import { NoteForm } from "@/components/admin/orders/NoteForm";
import { OrderStepper } from "@/components/admin/orders/OrderStepper";
import { QuickAction } from "@/components/admin/orders/QuickAction";
import { ShipForm } from "@/components/admin/orders/ShipForm";
import { orderTrackingUrl, siteOrigin } from "@/components/admin/orders/site-origin";
import { orderStatusLabel, orderStatusTone } from "@/components/admin/orders/status";
import { AdminPageHeader, StatusPill } from "@/components/admin/ui/primitives";
import { requireAdmin } from "@/lib/admin/auth";
import { humanDateTime } from "@/lib/admin/human-time";
import { ORDER_TEMPLATES, orderMessage, orderTemplateForStatus } from "@/lib/admin/message-templates";
import { isUuid } from "@/lib/admin/paths";
import { formatPrice } from "@/lib/currency";
import { FINGERS, SIZE_LABELS, parseFitProfile } from "@/lib/fit-profile";
import { ORDER_PRIMARY_ACTION, isOrderStatus } from "@/lib/order-status";
import { getPrisma } from "@/lib/prisma/db";
import { getSiteContent } from "@/lib/site-content";
import { firstName, shortReference } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Order | Studio",
  robots: { index: false, follow: false },
};

function Card({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5 ${className}`}>
      {title && <h2 className="text-base font-semibold text-foreground">{title}</h2>}
      {children}
    </section>
  );
}

export default async function AdminOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ship?: string }>;
}) {
  const [{ id }, { ship }] = await Promise.all([params, searchParams]);
  await requireAdmin(`/admin/orders/${id}`);
  if (!isUuid(id)) notFound();

  const [order, content, origin] = await Promise.all([
    getPrisma().orders.findUnique({
      where: { id },
      include: { order_items: { orderBy: [{ created_at: "asc" }, { id: "asc" }] } },
    }),
    getSiteContent(),
    siteOrigin(),
  ]);
  if (!order) notFound();

  const status = isOrderStatus(order.status) ? order.status : null;
  const next = status ? ORDER_PRIMARY_ACTION[status] : null;
  const reference = shortReference(order.id);
  const name = order.customer_name || "Customer";
  const total = order.total_minor ?? (order.subtotal_minor > 0 ? order.subtotal_minor : null);
  const trackingUrl = orderTrackingUrl(origin, order.order_token);
  const fit = parseFitProfile(order.fit_profile);
  const now = new Date();

  const context = {
    customerName: order.customer_name,
    reference,
    total: total === null ? null : formatPrice(total),
    paymentInstructions: content.payment.instructions,
    courier: order.courier_name,
    trackingNumber: order.tracking_number,
    trackingUrl,
    signature: content.identity.shortName || "Fufs",
  };
  const templates = ORDER_TEMPLATES.map((template) => ({ ...template, text: orderMessage(template.id, context) }));
  const suggested = status ? templates.find((template) => template.id === orderTemplateForStatus(status)) : undefined;

  const address = [
    order.shipping_address,
    order.shipping_address_line_2,
    [order.shipping_city, order.shipping_region, order.shipping_postal_code].filter(Boolean).join(", "),
    order.shipping_country,
  ].filter(Boolean);

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-5">
      <AdminPageHeader
        back={{ href: "/admin/orders", label: "← All orders" }}
        title={name}
        description={`Order #${reference} · ${humanDateTime(order.created_at, now)}`}
        actions={<StatusPill tone={orderStatusTone(order.status)} className="px-3 py-1.5 text-sm">{orderStatusLabel(order.status)}</StatusPill>}
      />

      {/* What to do next */}
      <Card>
        {status && <OrderStepper status={status} />}

        {next && status && (
          <div className="grid gap-3 border-t border-border pt-4">
            {next.to === "shipped" ? (
              <ShipForm orderId={order.id} version={order.revision} startOpen={ship === "1"} />
            ) : (
              <div className="flex flex-wrap gap-2">
                <QuickAction
                  action={moveOrderAction}
                  fields={{ id: order.id, version: order.revision, to: next.to }}
                  label={next.label}
                  variant="accent"
                  size="lg"
                  className="w-full sm:w-auto"
                />
              </div>
            )}
            {(status === "requested" || status === "pending_payment") && (
              <p className="text-sm text-muted-foreground">
                Message {firstName(order.customer_name)} to agree the total and payment, then confirm.
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          {suggested && (
            <WhatsAppButton
              text={suggested.text}
              phone={order.customer_phone}
              label={`Send “${suggested.label}”`}
              className="flex-1 sm:flex-none"
            />
          )}
          <MessageMenu
            templates={templates}
            channels={{ phone: order.customer_phone, email: order.customer_email, emailSubject: `Your order #${reference}` }}
            className="flex-1 sm:flex-none"
          />
        </div>

        {status && next && (
          <div className="flex justify-end">
            <QuickAction
              action={moveOrderAction}
              fields={{ id: order.id, version: order.revision, to: "cancelled" }}
              label="Cancel order"
              pendingLabel="Cancelling…"
              variant="ghost"
              size="sm"
              confirm={`Cancel ${name}'s order #${reference}? The customer will see it as cancelled.`}
              className="text-danger hover:text-danger"
            />
          </div>
        )}
      </Card>

      {(order.courier_name || order.tracking_number) && (
        <Card title="Delivery">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-muted-foreground">Courier</dt><dd className="font-medium">{order.courier_name ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">Tracking number</dt><dd className="break-all font-medium">{order.tracking_number ?? "—"}</dd></div>
            {order.shipped_at && <div className="col-span-2"><dt className="text-muted-foreground">Sent</dt><dd>{humanDateTime(order.shipped_at, now)}</dd></div>}
          </dl>
          {(status === "shipped" || status === "completed") && (
            <ShipForm
              orderId={order.id}
              version={order.revision}
              mode="update"
              defaultCourier={order.courier_name}
              defaultTracking={order.tracking_number}
            />
          )}
        </Card>
      )}

      <Card title="Customer">
        <div className="grid gap-1 text-sm">
          <p className="text-[15px] font-semibold">{name}</p>
          {order.customer_phone && <p className="text-muted-foreground">{order.customer_phone}</p>}
          {order.customer_email && <p className="break-all text-muted-foreground">{order.customer_email}</p>}
        </div>
        <ContactActions phone={order.customer_phone} email={order.customer_email} />
        {address.length > 0 && (
          <div className="flex gap-2 rounded-xl bg-surface-subtle/60 p-3 text-sm">
            <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <p className="whitespace-pre-line">{address.join("\n")}</p>
          </div>
        )}
        {order.customer_note && (
          <div className="grid gap-1">
            <p className="text-xs font-medium text-muted-foreground">Their note</p>
            <p className="whitespace-pre-line rounded-xl border border-border p-3 text-sm leading-relaxed">{order.customer_note}</p>
          </div>
        )}
      </Card>

      <Card title={`${order.order_items.reduce((sum, item) => sum + item.quantity, 0)} ${order.order_items.length === 1 && order.order_items[0].quantity === 1 ? "set" : "sets"}`}>
        <ul className="divide-y divide-border">
          {order.order_items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 first:pt-0">
              <div className="grid min-w-0 gap-0.5">
                <Link href={`/product/${item.product_slug}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-semibold hover:text-accent">
                  {item.quantity > 1 ? `${item.quantity} × ` : ""}{item.product_name}
                  <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span className="sr-only">(opens the product page)</span>
                </Link>
                <p className="text-sm text-muted-foreground">
                  {[item.selected_size_label && `Size ${item.selected_size_label}`, item.selected_length, item.product_shape].filter(Boolean).join(" · ")}
                </p>
              </div>
              <p className="text-sm font-medium">{item.line_total_minor === null ? "Price to confirm" : formatPrice(item.line_total_minor)}</p>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t border-border pt-3 text-[15px] font-semibold">
          <span>Total</span>
          <span>{total === null ? "Price to confirm" : formatPrice(total)}</span>
        </div>
        {order.total_minor === null && total !== null && (
          <p className="text-xs text-muted-foreground">Sets only — agree delivery with the customer.</p>
        )}
      </Card>

      {fit && (
        <Card title="Their nail sizes">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Ruler className="size-4" aria-hidden="true" />
            Measured with the Fit Finder ({fit.method === "screen" ? "on screen" : "with a tape"}) · best fit:{" "}
            <span className="font-semibold text-foreground">{SIZE_LABELS[fit.recommended]}</span>
          </p>
          <dl className="grid grid-cols-5 gap-2 text-center">
            {FINGERS.map((finger, index) => (
              <div key={finger} className="rounded-xl bg-surface-subtle/70 px-1 py-2.5">
                <dt className="text-[11px] text-muted-foreground">{finger}</dt>
                <dd className="text-sm font-semibold tabular-nums">{fit.widths[index]}<span className="text-[11px] font-normal text-muted-foreground"> mm</span></dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      <Card>
        <NoteForm action={saveOrderNoteAction} id={order.id} defaultValue={order.admin_note ?? ""} />
      </Card>

      <p className="text-center text-xs text-muted-foreground">
        The customer can follow this order at{" "}
        <a href={trackingUrl} target="_blank" rel="noreferrer" className="break-all text-accent hover:underline">their tracking page</a>.
      </p>
    </div>
  );
}
