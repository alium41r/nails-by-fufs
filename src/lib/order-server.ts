import "server-only";

import type { CheckoutErrors, CheckoutFormState } from "@/data/checkout";
import type { Prisma } from "@/generated/prisma/client";
import { STORE_CURRENCY } from "@/lib/currency";
import type { FitProfile } from "@/lib/fit-profile";
import {
  SIZE_LABELS,
  isValidCurrency,
  validateOrderLines,
  type OrderErrorCode,
  type OrderSummary,
} from "@/lib/order-validation";

/**
 * Server-authoritative order creation.
 *
 * The take-a-client signature is deliberate: the server action runs this inside
 * a transaction so an order and its items are written atomically, and tests can
 * run the exact production code path inside a transaction they roll back.
 *
 * Each line snapshots its current catalogue price. A null price or order total
 * means the studio needs to quote it separately.
 */

export type { OrderSummary };

export type CreateOrderResult =
  | { ok: true; order: OrderSummary; alreadyExisted: boolean }
  | { ok: false; code: OrderErrorCode; message: string; details?: string[]; fieldErrors?: CheckoutErrors };

const MAX_ORDER_AMOUNT = 2_147_483_647;

const summarySelect = {
  id: true,
  status: true,
  currency: true,
  subtotal_minor: true,
  total_minor: true,
} satisfies Prisma.ordersSelect;

function summarise(
  order: Prisma.ordersGetPayload<{ select: typeof summarySelect }>,
  items: { quantity: number }[],
  alreadyExisted: boolean,
): CreateOrderResult {
  return {
    ok: true,
    alreadyExisted,
    order: {
      orderId: order.id,
      status: order.status,
      currency: order.currency,
      subtotalMinor: order.subtotal_minor,
      totalMinor: order.total_minor,
      pricingPending: order.total_minor === null,
      totalQuantity: items.reduce((sum, item) => sum + item.quantity, 0),
      lineCount: items.length,
    },
  };
}

async function findExistingOrder(db: Prisma.TransactionClient, orderToken: string) {
  const existing = await db.orders.findUnique({
    where: { order_token: orderToken },
    select: { ...summarySelect, order_items: { select: { quantity: true } } },
  });
  return existing ? summarise(existing, existing.order_items, true) : null;
}

export async function createOrderFromCart(
  db: Prisma.TransactionClient,
  rawItems: unknown,
  orderToken: string,
  contact: CheckoutFormState,
  /** Already validated with `parseFitProfile`; null when none was sent or it was invalid. */
  fitProfile: FitProfile | null = null,
): Promise<CreateOrderResult> {
  // Idempotency first: a retry with the same token returns the original order
  // rather than creating a second one, and never re-prices it.
  const existing = await findExistingOrder(db, orderToken);
  if (existing) return existing;

  const parsed = validateOrderLines(rawItems);
  if (!parsed.ok) return { ok: false, code: parsed.code, message: parsed.message };
  const lines = parsed.lines;

  const products = await db.products.findMany({
    where: { id: { in: lines.map((line) => line.productId) } },
    select: {
      id: true,
      slug: true,
      name: true,
      descriptor: true,
      shape: true,
      finish: true,
      price_minor: true,
      currency: true,
      is_active: true,
      archived_at: true,
      // Nullable: a product may exist without a collection now.
      collections: { select: { slug: true, is_active: true, archived_at: true } },
    },
  });

  const byId = new Map(products.map((product) => [product.id, product]));
  const unavailable: string[] = [];
  const available: {
    line: (typeof lines)[number];
    product: (typeof products)[number];
    unitPriceMinor: number | null;
  }[] = [];

  for (const line of lines) {
    const product = byId.get(line.productId);

    // Missing, unpublished, archived, or inside a collection that is any of
    // those: not orderable. Deliberately repeats the storefront's public
    // visibility rule rather than trusting that the bag came from a visible page
    // — a bag survives in the customer's browser across a catalogue change, so
    // this is the check that actually decides whether an order may be placed.
    if (
      !product ||
      !product.is_active ||
      product.archived_at !== null ||
      product.collections === null ||
      !product.collections.is_active ||
      product.collections.archived_at !== null
    ) {
      unavailable.push(product?.name ?? "A set in your bag");
      continue;
    }

    available.push({
      line,
      product,
      unitPriceMinor: isValidCurrency(product.currency) ? product.price_minor : null,
    });
  }

  if (unavailable.length > 0) {
    return {
      ok: false,
      code: "unavailable",
      message: "Some sets in your bag are no longer available. Please review your bag and try again.",
      details: unavailable,
    };
  }

  const subtotalMinor = available.reduce(
    (sum, entry) => sum + (entry.unitPriceMinor ?? 0) * entry.line.quantity,
    0,
  );
  if (subtotalMinor > MAX_ORDER_AMOUNT) {
    return {
      ok: false,
      code: "invalid_input",
      message: "The bag total is too high for one request. Please split it into two requests.",
    };
  }
  const pricingPending = available.some((entry) => entry.unitPriceMinor === null);

  // ON CONFLICT DO NOTHING lets simultaneous retries wait for the first
  // transaction and read its committed order without aborting their own.
  const [order] = await db.orders.createManyAndReturn({
    data: [{
      order_token: orderToken,
      currency: STORE_CURRENCY,
      subtotal_minor: subtotalMinor,
      total_minor: pricingPending ? null : subtotalMinor,
      status: "requested",
      customer_name: contact.fullName,
      customer_email: contact.email,
      customer_phone: contact.phone,
      shipping_country: contact.country,
      shipping_address: contact.addressLine1,
      shipping_address_line_2: contact.addressLine2 || null,
      shipping_city: contact.city,
      shipping_region: contact.region || null,
      shipping_postal_code: contact.postalCode || null,
      customer_note: contact.deliveryNotes || null,
      // Snapshot of the customer's measured widths, so the studio sees exact mm.
      fit_profile: fitProfile ? (fitProfile as unknown as Prisma.InputJsonObject) : undefined,
    }],
    skipDuplicates: true,
    select: summarySelect,
  });
  if (!order) {
    const concurrentOrder = await findExistingOrder(db, orderToken);
    if (concurrentOrder) return concurrentOrder;
    throw new Error("Could not retrieve an existing order request.");
  }

  await db.order_items.createMany({
    data: available.map((entry) => ({
      order_id: order.id,
      product_id: entry.product.id,
      // Immutable snapshot: everything the customer saw, copied at purchase time.
      product_slug: entry.product.slug,
      product_name: entry.product.name,
      product_descriptor: entry.product.descriptor,
      product_shape: entry.product.shape,
      product_finish: entry.product.finish,
      // Empty string when the product has no collection. This is a historical
      // snapshot, so it records what was true at purchase time.
      collection_slug: entry.product.collections?.slug ?? "",
      selected_size: entry.line.size,
      selected_size_label: SIZE_LABELS[entry.line.size],
      selected_length: entry.line.length,
      unit_price_minor: entry.unitPriceMinor,
      currency: STORE_CURRENCY,
      quantity: entry.line.quantity,
      line_total_minor: entry.unitPriceMinor === null ? null : entry.unitPriceMinor * entry.line.quantity,
    })),
  });

  return summarise(
    order,
    available.map((entry) => ({ quantity: entry.line.quantity })),
    false,
  );
}
