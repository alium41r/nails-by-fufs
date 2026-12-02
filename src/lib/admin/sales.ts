/**
 * Sales ledger maths: the pure part, shared by the Sales page, its actions, the
 * CSV export and the tests. No database or React imports.
 *
 * Money is in minor units (paisa) everywhere, like every other price here.
 * The share is in basis points (2000 = 20%).
 */

export type SaleKind = "shop" | "custom" | "booking" | "other";

export const SALE_KIND_LABELS: Record<SaleKind, string> = {
  shop: "Shop order",
  custom: "Custom set",
  booking: "Booking",
  other: "Sold elsewhere",
};

export interface Sale {
  /** Unique across kinds: `${kind}:${sourceId}`. */
  key: string;
  kind: SaleKind;
  sourceId: string;
  /** YYYY-MM-DD, studio time. */
  date: string;
  title: string;
  customer: string | null;
  /** What it sold for; null until a price is recorded. */
  priceMinor: number | null;
  /** True when the price was typed in, false when it is the website price. */
  priceSet: boolean;
  /** The website's own price, when there is one (shop orders). */
  listedMinor: number | null;
  href: string | null;
}

/** The largest amount any field accepts: PKR 10,000,000. */
export const MAX_AMOUNT_MINOR = 1_000_000_000;

export const DEFAULT_SHARE_BASIS_POINTS = 2000;

/**
 * Reads a rupee amount as typed: "4500", "4,500", "PKR 4,500", "Rs. 4500.50".
 * Returns minor units, or null when it is not a usable amount.
 */
export function parseRupees(input: string): number | null {
  const cleaned = input
    .trim()
    .replace(/^(pkr|rs\.?|₨)\s*/i, "")
    .replace(/[,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const minor = Math.round(Number.parseFloat(cleaned) * 100);
  return Number.isSafeInteger(minor) && minor >= 0 && minor <= MAX_AMOUNT_MINOR ? minor : null;
}

/** "20" or "17.5" → basis points; null when outside 0–100. */
export function parsePercent(input: string): number | null {
  const cleaned = input.trim().replace(/%$/, "").trim();
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(cleaned)) return null;
  const points = Math.round(Number.parseFloat(cleaned) * 100);
  return points >= 0 && points <= 10_000 ? points : null;
}

/** 2000 → "20%", 1750 → "17.5%". */
export function formatPercent(basisPoints: number): string {
  return `${Number((basisPoints / 100).toFixed(2))}%`;
}

/** The share of an amount, rounded to the nearest whole rupee. */
export function shareOf(amountMinor: number, basisPoints: number): number {
  return Math.round((amountMinor * basisPoints) / 10_000 / 100) * 100;
}

/** Minor units → the plain number to prefill a rupee field with ("4500"). */
export function rupeesInput(minor: number | null | undefined): string {
  if (minor === null || minor === undefined) return "";
  return minor % 100 === 0 ? String(minor / 100) : (minor / 100).toFixed(2);
}

/* -------------------------------------------------------------------------- */
/* Periods                                                                     */
/* -------------------------------------------------------------------------- */

export type SalesPeriod = "month" | "last-month" | "year" | "all";

export const SALES_PERIODS: { key: SalesPeriod; label: string }[] = [
  { key: "month", label: "This month" },
  { key: "last-month", label: "Last month" },
  { key: "year", label: "This year" },
  { key: "all", label: "All time" },
];

export function isSalesPeriod(value: unknown): value is SalesPeriod {
  return SALES_PERIODS.some((period) => period.key === value);
}

/** Inclusive YYYY-MM-DD bounds for a period, given today's studio date. */
export function periodRange(period: SalesPeriod, today: string): { from: string; to: string } | null {
  const [year, month] = today.split("-").map(Number);
  const pad = (n: number) => String(n).padStart(2, "0");
  const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  switch (period) {
    case "month":
      return { from: `${year}-${pad(month)}-01`, to: `${year}-${pad(month)}-${pad(lastDay(year, month))}` };
    case "last-month": {
      const y = month === 1 ? year - 1 : year;
      const m = month === 1 ? 12 : month - 1;
      return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(lastDay(y, m))}` };
    }
    case "year":
      return { from: `${year}-01-01`, to: `${year}-12-31` };
    case "all":
      return null;
  }
}

export function inPeriod(date: string, range: { from: string; to: string } | null): boolean {
  return !range || (date >= range.from && date <= range.to);
}

/* -------------------------------------------------------------------------- */
/* Totals                                                                      */
/* -------------------------------------------------------------------------- */

export interface SalesTotals {
  count: number;
  soldMinor: number;
  shareMinor: number;
}

export function totalsFor(sales: readonly Sale[], basisPoints: number): SalesTotals {
  const priced = sales.filter((sale) => sale.priceMinor !== null);
  const soldMinor = priced.reduce((sum, sale) => sum + (sale.priceMinor ?? 0), 0);
  return { count: priced.length, soldMinor, shareMinor: shareOf(soldMinor, basisPoints) };
}

/** Newest first; groups sales by calendar month ("2026-11"). */
export function groupByMonth(sales: readonly Sale[]): { month: string; sales: Sale[] }[] {
  const groups = new Map<string, Sale[]>();
  for (const sale of [...sales].sort((a, b) => (a.date === b.date ? b.key.localeCompare(a.key) : b.date.localeCompare(a.date)))) {
    const month = sale.date.slice(0, 7);
    const list = groups.get(month) ?? [];
    list.push(sale);
    groups.set(month, list);
  }
  return [...groups].map(([month, list]) => ({ month, sales: list }));
}

/** "2026-11" → "November 2026". */
export function monthLabel(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "2026-11-04" → "4 Nov". */
export function shortDate(date: string, withYear = false): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
}

/* -------------------------------------------------------------------------- */
/* CSV                                                                         */
/* -------------------------------------------------------------------------- */

function csvCell(value: string | number): string {
  const text = String(value);
  // Neutralise spreadsheet formulas, then quote.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

const rupees = (minor: number) => (minor / 100).toFixed(2);

export function salesCsv(sales: readonly Sale[], basisPoints: number): string {
  const rows: (string | number)[][] = [
    ["Date", "Type", "What", "Customer", "Sold for (PKR)", `Share ${formatPercent(basisPoints)} (PKR)`],
  ];
  for (const { month, sales: list } of groupByMonth(sales)) {
    void month;
    for (const sale of list) {
      if (sale.priceMinor === null) continue;
      rows.push([
        sale.date,
        SALE_KIND_LABELS[sale.kind],
        sale.title,
        sale.customer ?? "",
        rupees(sale.priceMinor),
        rupees(shareOf(sale.priceMinor, basisPoints)),
      ]);
    }
  }
  const totals = totalsFor(sales, basisPoints);
  rows.push(["Total", "", `${totals.count} ${totals.count === 1 ? "sale" : "sales"}`, "", rupees(totals.soldMinor), rupees(totals.shareMinor)]);
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
