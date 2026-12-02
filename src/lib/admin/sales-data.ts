import "server-only";

import { AVAILABLE_LENGTHS, AVAILABLE_SHAPES } from "@/data/custom-order";
import { serviceName } from "@/data/appointment";
import { lahoreParts } from "@/lib/admin/human-time";
import { DEFAULT_SHARE_BASIS_POINTS, type Sale } from "@/lib/admin/sales";
import { EARNED_ORDER_STATUSES } from "@/lib/order-status";
import { getPrisma } from "@/lib/prisma/db";
import { shortReference } from "@/lib/whatsapp";

const shapeName = (id: string) => AVAILABLE_SHAPES.find((shape) => shape.id === id)?.name ?? id;
const lengthName = (id: string) => AVAILABLE_LENGTHS.find((length) => length.id === id)?.name ?? id;
const isoDate = (value: Date) => value.toISOString().slice(0, 10);

function itemsSummary(items: { product_name: string; quantity: number }[]): string {
  if (items.length === 0) return "Shop order";
  const [first, ...rest] = items;
  const firstLabel = `${first.quantity > 1 ? `${first.quantity} × ` : ""}${first.product_name}`;
  const more = rest.reduce((sum, item) => sum + item.quantity, 0);
  return more > 0 ? `${firstLabel} + ${more} more` : firstLabel;
}

export interface SharePayment {
  id: string;
  date: string;
  amountMinor: number;
  note: string | null;
}

export interface SalesLedger {
  sales: Sale[];
  payments: SharePayment[];
  basisPoints: number;
  today: string;
}

/**
 * Everything that counts as a sale, as one list:
 *
 * - shop orders once confirmed (and not cancelled) — at the "sold for" price
 *   when one was recorded, otherwise the order total;
 * - accepted custom sets and confirmed bookings that have taken place — these
 *   have no website price, so they need one typed in;
 * - sales recorded by hand for things sold outside the website.
 */
export async function loadSalesLedger(now: Date = new Date()): Promise<SalesLedger> {
  const prisma = getPrisma();
  const today = lahoreParts(now).date;

  const [orders, custom, bookings, manual, payments, settings] = await Promise.all([
    prisma.orders.findMany({
      where: { status: { in: [...EARNED_ORDER_STATUSES] } },
      select: {
        id: true,
        created_at: true,
        customer_name: true,
        total_minor: true,
        subtotal_minor: true,
        sold_price_minor: true,
        order_items: { select: { product_name: true, quantity: true }, orderBy: { created_at: "asc" } },
      },
    }),
    prisma.custom_order_requests.findMany({
      where: { status: "accepted" },
      select: { id: true, created_at: true, name: true, shape: true, length: true, sold_price_minor: true },
    }),
    prisma.appointment_requests.findMany({
      where: { status: "confirmed", preferred_date: { lte: new Date(`${today}T00:00:00Z`) } },
      select: { id: true, preferred_date: true, name: true, service_type: true, sold_price_minor: true },
    }),
    prisma.studio_sales.findMany({
      select: { id: true, sold_on: true, description: true, amount_minor: true, note: true },
    }),
    prisma.share_payments.findMany({
      orderBy: [{ paid_on: "desc" }, { created_at: "desc" }],
      select: { id: true, paid_on: true, amount_minor: true, note: true },
    }),
    prisma.sales_settings.findUnique({ where: { id: true }, select: { share_basis_points: true } }),
  ]);

  const sales: Sale[] = [
    ...orders.map((order): Sale => {
      const listed = order.total_minor ?? (order.subtotal_minor > 0 ? order.subtotal_minor : null);
      return {
        key: `shop:${order.id}`,
        kind: "shop",
        sourceId: order.id,
        date: lahoreParts(order.created_at).date,
        title: `${itemsSummary(order.order_items)} · #${shortReference(order.id)}`,
        customer: order.customer_name,
        priceMinor: order.sold_price_minor ?? listed,
        priceSet: order.sold_price_minor !== null,
        listedMinor: listed,
        href: `/admin/orders/${order.id}`,
      };
    }),
    ...custom.map((request): Sale => ({
      key: `custom:${request.id}`,
      kind: "custom",
      sourceId: request.id,
      date: lahoreParts(request.created_at).date,
      title: `Custom ${shapeName(request.shape)} set, ${lengthName(request.length).toLowerCase()}`,
      customer: request.name,
      priceMinor: request.sold_price_minor,
      priceSet: request.sold_price_minor !== null,
      listedMinor: null,
      href: `/admin/custom-orders/${request.id}`,
    })),
    ...bookings.map((booking): Sale => ({
      key: `booking:${booking.id}`,
      kind: "booking",
      sourceId: booking.id,
      date: isoDate(booking.preferred_date),
      title: `Studio booking · ${serviceName(booking.service_type, "shortName")}`,
      customer: booking.name,
      priceMinor: booking.sold_price_minor,
      priceSet: booking.sold_price_minor !== null,
      listedMinor: null,
      href: `/admin/appointments/${booking.id}`,
    })),
    ...manual.map((sale): Sale => ({
      key: `other:${sale.id}`,
      kind: "other",
      sourceId: sale.id,
      date: isoDate(sale.sold_on),
      title: sale.description,
      customer: sale.note,
      priceMinor: sale.amount_minor,
      priceSet: true,
      listedMinor: null,
      href: null,
    })),
  ];

  return {
    sales,
    payments: payments.map((payment) => ({
      id: payment.id,
      date: isoDate(payment.paid_on),
      amountMinor: payment.amount_minor,
      note: payment.note,
    })),
    basisPoints: settings?.share_basis_points ?? DEFAULT_SHARE_BASIS_POINTS,
    today,
  };
}
