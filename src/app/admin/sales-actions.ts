"use server";

import { revalidatePath } from "next/cache";

import type { QuickActionResult } from "@/components/admin/orders/action-result";
import { getAdminUser } from "@/lib/admin/auth";
import { lahoreParts } from "@/lib/admin/human-time";
import { isUuid } from "@/lib/admin/paths";
import { formatPercent, parsePercent, parseRupees } from "@/lib/admin/sales";
import { formatPrice } from "@/lib/currency";
import { getPrisma } from "@/lib/prisma/db";

/**
 * Sales page actions. Each re-checks the admin session itself and returns a
 * short result for the button that sent it.
 */

const NOT_ADMIN: QuickActionResult = { ok: false, error: "Please sign in again." };
const BAD_AMOUNT = "Type the amount in rupees, like 4500.";

function field(data: FormData, name: string, max = 500): string {
  const value = data.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** A YYYY-MM-DD that is a real date, not in the future and not before 2020. */
function pastDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  if (value < "2020-01-01" || value > lahoreParts(new Date()).date) return null;
  return date;
}

function refresh() {
  revalidatePath("/admin/sales");
}

/**
 * Records what a shop order, custom set or booking actually sold for.
 * Fields: `kind` (shop | custom | booking), `id`, `price` (rupees; empty clears
 * it, which puts a shop order back on its website total).
 */
export async function setSoldPriceAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;

  const kind = field(data, "kind", 20);
  const id = field(data, "id", 64);
  const raw = field(data, "price", 40);
  if (!isUuid(id) || !["shop", "custom", "booking"].includes(kind)) {
    return { ok: false, error: "Reload the page and try again." };
  }
  const price = raw === "" ? null : parseRupees(raw);
  if (raw !== "" && price === null) return { ok: false, error: BAD_AMOUNT };

  const prisma = getPrisma();
  const where = { id };
  const update = { sold_price_minor: price };
  const result =
    kind === "shop"
      ? await prisma.orders.updateMany({ where, data: update })
      : kind === "custom"
        ? await prisma.custom_order_requests.updateMany({ where, data: update })
        : await prisma.appointment_requests.updateMany({ where, data: update });
  if (result.count === 0) return { ok: false, error: "That sale no longer exists. Reload the page." };

  refresh();
  if (price === null) return { ok: true, message: kind === "shop" ? "Back to the website price." : "Price cleared." };
  return { ok: true, message: price === 0 ? "Marked as no charge." : `Saved: sold for ${formatPrice(price)}.` };
}

/** Fields: `date`, `description`, `price`, `note`. */
export async function addOtherSaleAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;

  const date = pastDate(field(data, "date", 10));
  const description = field(data, "description", 200);
  const price = parseRupees(field(data, "price", 40));
  const note = field(data, "note", 500);
  if (!description) return { ok: false, error: "Say what was sold, e.g. \"Pink chrome set\"." };
  if (price === null) return { ok: false, error: BAD_AMOUNT };
  if (!date) return { ok: false, error: "Pick the day it sold (today or earlier)." };

  await getPrisma().studio_sales.create({
    data: { sold_on: date, description, amount_minor: price, note: note || null },
  });
  refresh();
  return { ok: true, message: `Sale added: ${formatPrice(price)}.` };
}

/** Fields: `id`. */
export async function deleteOtherSaleAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;
  const id = field(data, "id", 64);
  if (!isUuid(id)) return { ok: false, error: "Reload the page and try again." };
  await getPrisma().studio_sales.deleteMany({ where: { id } });
  refresh();
  return { ok: true, message: "Sale removed." };
}

/** Fields: `date`, `price`, `note`. */
export async function recordSharePaymentAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;

  const date = pastDate(field(data, "date", 10));
  const price = parseRupees(field(data, "price", 40));
  const note = field(data, "note", 500);
  if (price === null || price === 0) return { ok: false, error: BAD_AMOUNT };
  if (!date) return { ok: false, error: "Pick the day it was paid (today or earlier)." };

  await getPrisma().share_payments.create({
    data: { paid_on: date, amount_minor: price, note: note || null },
  });
  refresh();
  return { ok: true, message: `Payment of ${formatPrice(price)} recorded.` };
}

/** Fields: `id`. */
export async function deleteSharePaymentAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;
  const id = field(data, "id", 64);
  if (!isUuid(id)) return { ok: false, error: "Reload the page and try again." };
  await getPrisma().share_payments.deleteMany({ where: { id } });
  refresh();
  return { ok: true, message: "Payment removed." };
}

/** Fields: `percent`. */
export async function setSharePercentAction(_previous: QuickActionResult, data: FormData): Promise<QuickActionResult> {
  if (!(await getAdminUser())) return NOT_ADMIN;
  const points = parsePercent(field(data, "percent", 10));
  if (points === null) return { ok: false, error: "Type a percentage between 0 and 100, like 20." };

  await getPrisma().sales_settings.upsert({
    where: { id: true },
    create: { id: true, share_basis_points: points },
    update: { share_basis_points: points },
  });
  refresh();
  return { ok: true, message: `Share set to ${formatPercent(points)}.` };
}
