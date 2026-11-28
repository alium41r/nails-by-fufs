"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin } from "@/lib/admin/auth";
import { normalizeAdminNote } from "@/lib/admin/lifecycle";
import { getOrderStatusOptions, isOrderStatus } from "@/lib/admin/order-status";
import { isUuid } from "@/lib/admin/paths";
import { getPrisma } from "@/lib/prisma/db";

export async function updateOrderStatusAction(data: FormData) {
  await requireAdmin("/admin/orders");

  const id = data.get("id");
  const next = data.get("status");
  const view = data.get("view");
  const rawVersion = data.get("version");
  const search = data.get("q");
  const page = data.get("page");
  const revision = typeof rawVersion === "string" && /^\d+$/.test(rawVersion) ? Number(rawVersion) : -1;
  const note = normalizeAdminNote(data.get("admin_note"));
  const query = new URLSearchParams();
  if (view === "open" || view === "in_progress" || isOrderStatus(view)) query.set("view", view);
  if (typeof id === "string" && isUuid(id)) query.set("id", id);
  if (typeof search === "string" && search.trim()) query.set("q", search.trim().slice(0, 200));
  if (typeof page === "string" && /^\d{1,5}$/.test(page)) query.set("page", page);

  function fail(message: string): never {
    query.set("error", message);
    redirect(`/admin/orders?${query}`);
  }

  if (typeof id !== "string" || !isUuid(id) || !isOrderStatus(next) || revision < 0 || revision >= 2_147_483_647) {
    fail("Reload this order and try again.");
  }

  const prisma = getPrisma();
  const order = await prisma.orders.findUnique({
    where: { id },
    select: { revision: true, status: true },
  }).catch(() => fail("The order could not be loaded. Please try again."));
  if (!order) fail("This order could not be found.");
  if (order.revision !== revision) {
    fail("This order changed while you were editing. Review it and try again.");
  }
  if (!isOrderStatus(order.status) || !getOrderStatusOptions(order.status).includes(next)) {
    fail("This order cannot move to that status.");
  }

  const result = await prisma.orders.updateMany({
    where: { id, revision, status: order.status },
    data: {
      status: next,
      admin_note: note,
      revision: { increment: 1 },
      ...(order.status === next ? {} : { status_updated_at: new Date() }),
    },
  }).catch(() => fail("The order could not be saved. Please try again."));
  if (result.count === 0) fail("This order changed while you were editing. Review it and try again.");

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  query.set("saved", "1");
  redirect(`/admin/orders?${query}`);
}
