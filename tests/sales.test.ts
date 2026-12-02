import { describe, expect, it } from "vitest";

import {
  formatPercent,
  groupByMonth,
  inPeriod,
  parsePercent,
  parseRupees,
  periodRange,
  rupeesInput,
  salesCsv,
  shareOf,
  totalsFor,
  type Sale,
} from "@/lib/admin/sales";

const sale = (overrides: Partial<Sale>): Sale => ({
  key: `shop:${Math.random()}`,
  kind: "shop",
  sourceId: "id",
  date: "2026-11-04",
  title: "Rose chrome",
  customer: "Ayesha",
  priceMinor: 450_000,
  priceSet: false,
  listedMinor: 450_000,
  href: null,
  ...overrides,
});

describe("parseRupees", () => {
  it("reads amounts the way they are typed", () => {
    expect(parseRupees("4500")).toBe(450_000);
    expect(parseRupees("4,500")).toBe(450_000);
    expect(parseRupees("PKR 4,500")).toBe(450_000);
    expect(parseRupees("Rs. 4500.50")).toBe(450_050);
    expect(parseRupees("0")).toBe(0);
  });

  it("refuses anything that is not an amount", () => {
    expect(parseRupees("")).toBeNull();
    expect(parseRupees("-5")).toBeNull();
    expect(parseRupees("abc")).toBeNull();
    expect(parseRupees("4.555")).toBeNull();
    expect(parseRupees("99999999999")).toBeNull();
  });
});

describe("share", () => {
  it("parses and formats percentages", () => {
    expect(parsePercent("20")).toBe(2000);
    expect(parsePercent("17.5%")).toBe(1750);
    expect(parsePercent("101")).toBeNull();
    expect(formatPercent(2000)).toBe("20%");
    expect(formatPercent(1750)).toBe("17.5%");
  });

  it("takes the share to the nearest rupee", () => {
    expect(shareOf(450_000, 2000)).toBe(90_000);
    expect(shareOf(123_456, 2000)).toBe(24_700);
  });

  it("totals only priced sales and shares the total", () => {
    const totals = totalsFor([sale({}), sale({ priceMinor: 250_000 }), sale({ priceMinor: null })], 2000);
    expect(totals).toEqual({ count: 2, soldMinor: 700_000, shareMinor: 140_000 });
  });

  it("prefills whole rupees without decimals", () => {
    expect(rupeesInput(450_000)).toBe("4500");
    expect(rupeesInput(450_050)).toBe("4500.50");
    expect(rupeesInput(null)).toBe("");
  });
});

describe("periods", () => {
  it("works out month, last month across a new year, and year", () => {
    expect(periodRange("month", "2026-02-10")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(periodRange("last-month", "2026-01-15")).toEqual({ from: "2025-12-01", to: "2025-12-31" });
    expect(periodRange("year", "2026-06-01")).toEqual({ from: "2026-01-01", to: "2026-12-31" });
    expect(periodRange("all", "2026-06-01")).toBeNull();
    expect(inPeriod("2026-02-28", periodRange("month", "2026-02-10"))).toBe(true);
    expect(inPeriod("2026-03-01", periodRange("month", "2026-02-10"))).toBe(false);
  });

  it("groups newest month first", () => {
    const groups = groupByMonth([sale({ date: "2026-10-02" }), sale({ date: "2026-11-20" }), sale({ date: "2026-11-01" })]);
    expect(groups.map((group) => group.month)).toEqual(["2026-11", "2026-10"]);
    expect(groups[0].sales.map((item) => item.date)).toEqual(["2026-11-20", "2026-11-01"]);
  });
});

describe("salesCsv", () => {
  it("writes one row per priced sale and a total, with formulas neutralised", () => {
    const csv = salesCsv([sale({ title: "=HYPERLINK(1)" }), sale({ priceMinor: null })], 2000);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain(`"'=HYPERLINK(1)"`);
    expect(lines[1]).toContain(`"4500.00","900.00"`);
    expect(lines[2]).toContain(`"Total"`);
  });
});
