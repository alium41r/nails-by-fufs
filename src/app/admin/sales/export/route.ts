import { getAdminUser } from "@/lib/admin/auth";
import { inPeriod, isSalesPeriod, periodRange, salesCsv } from "@/lib/admin/sales";
import { loadSalesLedger } from "@/lib/admin/sales-data";

export const dynamic = "force-dynamic";

/** The Sales page as a spreadsheet: one row per priced sale, plus a total. */
export async function GET(request: Request) {
  if (!(await getAdminUser())) {
    return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const param = new URL(request.url).searchParams.get("period");
  const period = isSalesPeriod(param) ? param : "all";
  const { sales, basisPoints, today } = await loadSalesLedger();
  const range = periodRange(period, today);
  const csv = salesCsv(
    sales.filter((sale) => inPeriod(sale.date, range)),
    basisPoints,
  );

  return new Response(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="nails-by-fufs-sales-${period}-${today}.csv"`,
      "Cache-Control": "no-store, private",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
