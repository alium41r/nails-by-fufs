import { describe, expect, it } from "vitest";

import { DEFAULT_COUNTRY, INITIAL_CHECKOUT_STATE, parseRememberedDetails } from "@/data/checkout";
import { parseFitProfile } from "@/lib/fit-profile";
import {
  MAX_LINE_ITEMS,
  MAX_QUANTITY_PER_LINE,
  SIZE_IDS,
  SIZE_LABELS,
  formatMinorUnits,
  isValidCurrency,
  isValidOrderToken,
  validateCheckoutContact,
  validateOrderLines,
} from "@/lib/order-validation";

const PRODUCT_A = "11111111-1111-4111-8111-111111111111";
const PRODUCT_B = "22222222-2222-4222-8222-222222222222";
const TOKEN = "0f8fad5b-d9cb-469f-a165-70867728950e";

const line = (overrides: Record<string, unknown> = {}) => ({
  productId: PRODUCT_A,
  size: "m",
  length: "Medium",
  quantity: 1,
  ...overrides,
});

describe("validateOrderLines", () => {
  it("accepts what the cart actually holds", () => {
    const result = validateOrderLines([line(), line({ productId: PRODUCT_B, size: "custom", length: "Long" })]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.lines).toEqual([
      { productId: PRODUCT_A, size: "m", length: "Medium", quantity: 1 },
      { productId: PRODUCT_B, size: "custom", length: "Long", quantity: 1 },
    ]);
  });

  it("rejects an empty or malformed bag", () => {
    expect(validateOrderLines([])).toMatchObject({ ok: false, code: "empty_cart" });
    for (const bad of [undefined, null, "items", 42, {}]) {
      expect(validateOrderLines(bad), String(bad)).toMatchObject({ ok: false, code: "invalid_input" });
    }
  });

  it("rejects product ids that are not catalogue uuids", () => {
    for (const productId of ["", "glazed-truffle", "../../etc/passwd", "1; drop table orders"]) {
      expect(validateOrderLines([line({ productId })]), productId).toMatchObject({
        ok: false,
        code: "invalid_input",
      });
    }
  });

  it("accepts only the option ids the storefront offers, case-insensitively", () => {
    for (const size of SIZE_IDS) {
      expect(validateOrderLines([line({ size })]).ok, size).toBe(true);
    }
    expect(validateOrderLines([line({ size: "M" })]).ok).toBe(true);
    expect(validateOrderLines([line({ size: "xxl" })]).ok).toBe(false);

    for (const length of ["Short", "Medium", "Long"]) {
      expect(validateOrderLines([line({ length })]).ok, length).toBe(true);
    }
    for (const length of ["short", "XL", ""]) {
      expect(validateOrderLines([line({ length })]), length).toMatchObject({ ok: false });
    }
  });

  it("bounds quantities like the cart does", () => {
    expect(validateOrderLines([line({ quantity: 1 })]).ok).toBe(true);
    expect(validateOrderLines([line({ quantity: MAX_QUANTITY_PER_LINE })]).ok).toBe(true);
    for (const quantity of [0, -1, MAX_QUANTITY_PER_LINE + 1, 1.5, Number.NaN, "3", null]) {
      expect(validateOrderLines([line({ quantity })]), String(quantity)).toMatchObject({
        ok: false,
        code: "invalid_input",
      });
    }
  });

  it("ignores price-shaped fields from the client", () => {
    const result = validateOrderLines([
      { ...line(), price: 1, unitPriceMinor: 1, currency: "XXX", lineTotalMinor: 1, name: "Free Set" },
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // Nothing but identity, options and quantity survives validation.
    expect(Object.keys(result.lines[0]).sort()).toEqual(["length", "productId", "quantity", "size"]);
  });

  it("merges duplicate configurations and caps the merged quantity", () => {
    const result = validateOrderLines([
      line({ quantity: 2 }),
      line({ quantity: 3 }),
      line({ productId: PRODUCT_B, quantity: MAX_QUANTITY_PER_LINE }),
      line({ productId: PRODUCT_B, quantity: MAX_QUANTITY_PER_LINE }),
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    // First-seen order preserved; duplicates summed, then clamped.
    expect(result.lines).toEqual([
      { productId: PRODUCT_A, size: "m", length: "Medium", quantity: 5 },
      { productId: PRODUCT_B, size: "m", length: "Medium", quantity: MAX_QUANTITY_PER_LINE },
    ]);
  });

  it("treats upper- and lower-case product UUIDs as the same product", () => {
    const uuid = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    expect(validateOrderLines([
      line({ productId: uuid }),
      line({ productId: uuid.toUpperCase() }),
    ])).toMatchObject({ ok: true, lines: [{ productId: uuid, quantity: 2 }] });
  });

  it("bounds how many lines one order may contain", () => {
    const many = Array.from({ length: MAX_LINE_ITEMS + 1 }, (_, index) =>
      line({ productId: `${String(index).padStart(8, "0")}-1111-4111-8111-111111111111` }),
    );
    expect(validateOrderLines(many)).toMatchObject({ ok: false, code: "invalid_input" });
    expect(validateOrderLines(many.slice(0, MAX_LINE_ITEMS)).ok).toBe(true);
  });
});

describe("submitted checkout details", () => {
  const valid = {
    ...INITIAL_CHECKOUT_STATE,
    fullName: " Shopper ",
    email: "shopper@example.com",
    phone: "0300 000 0000",
    country: "Pakistan",
    addressLine1: "Street 1",
    city: "Lahore",
  };

  it("keeps trimmed checkout fields and ignores unrelated input", () => {
    const result = validateCheckoutContact({ ...valid, price: 0 });
    expect(result).toEqual({ ok: true, contact: { ...valid, fullName: "Shopper" } });
  });

  it("returns field errors for missing, malformed, or oversized details", () => {
    expect(validateCheckoutContact({
      ...valid,
      fullName: {},
      email: "invalid",
      deliveryNotes: "x".repeat(501),
    })).toMatchObject({
      ok: false,
      fieldErrors: {
        fullName: expect.any(String),
        email: expect.any(String),
        deliveryNotes: expect.any(String),
      },
    });
  });
});

describe("simplified checkout", () => {
  const remembered = {
    fullName: "Ayesha Khan",
    phone: "0300 1234567",
    email: "ayesha@example.com",
    city: "Lahore",
    addressLine1: "House 1, Street 2",
    addressLine2: "",
    country: "Pakistan",
  };

  it("accepts an order without region or postal code", () => {
    const result = validateCheckoutContact({ ...INITIAL_CHECKOUT_STATE, ...remembered, region: "", postalCode: "" });
    expect(result.ok).toBe(true);
  });

  it("restores remembered details only when they are complete and valid", () => {
    expect(parseRememberedDetails(remembered)).toEqual(remembered);
    // Missing country falls back to Pakistan.
    expect(parseRememberedDetails({ ...remembered, country: "" })).toMatchObject({ country: DEFAULT_COUNTRY });
    // Extra keys (notes, prices) are never restored.
    expect(parseRememberedDetails({ ...remembered, deliveryNotes: "x", price: 1 })).toEqual(remembered);
    for (const bad of [null, "text", { ...remembered, email: "nope" }, { ...remembered, fullName: "" }, { ...remembered, city: "x".repeat(81) }]) {
      expect(parseRememberedDetails(bad)).toBeNull();
    }
  });

  it("validates the fit profile sent with an order, dropping anything invalid", () => {
    const profile = parseFitProfile({ widths: [16, 12, 13, 12, 10], method: "tape", recommended: "xs" });
    // The recommendation is recomputed from the widths, not trusted.
    expect(profile).toMatchObject({ version: 1, widths: [16, 12, 13, 12, 10], recommended: "m" });
    for (const bad of [null, "m", { widths: [16, 12] }, { widths: [100, 12, 13, 12, 10] }]) {
      expect(parseFitProfile(bad)).toBeNull();
    }
  });
});

describe("order tokens and money", () => {
  it("recognises well-formed idempotency tokens only", () => {
    expect(isValidOrderToken(TOKEN)).toBe(true);
    expect(isValidOrderToken(TOKEN.replace(/-/g, ""))).toBe(false);
    expect(isValidOrderToken("")).toBe(false);
    expect(isValidOrderToken(null)).toBe(false);
    expect(isValidOrderToken(123)).toBe(false);
  });

  it("accepts PKR and nothing else", () => {
    expect(isValidCurrency("PKR")).toBe(true);
    expect(isValidCurrency("pkr")).toBe(true);
    expect(isValidCurrency("USD")).toBe(false);
    expect(isValidCurrency("eur")).toBe(false);
    expect(isValidCurrency("US")).toBe(false);
    expect(isValidCurrency("PKRR")).toBe(false);
    expect(isValidCurrency(null)).toBe(false);
  });

  it("formats authoritative minor-unit totals without floating point drift", () => {
    expect(formatMinorUnits(4500)).toBe("PKR 45");
    expect(formatMinorUnits(0)).toBe("PKR 0");
    expect(formatMinorUnits(5)).toBe("PKR 0.05");
    expect(formatMinorUnits(10200)).toBe("PKR 102");
    expect(formatMinorUnits(999999)).toBe("PKR 9,999.99");
  });

  it("keeps one label source for the snapshot", () => {
    expect(SIZE_LABELS).toEqual({ xs: "XS", s: "S", m: "M", l: "L", custom: "Custom" });
  });
});
