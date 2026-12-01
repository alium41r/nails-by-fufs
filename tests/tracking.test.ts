import { describe, expect, it } from "vitest";

import {
  bookingCalendarFile,
  bookingTimeline,
  compactPrice,
  contactMatches,
  customTimeline,
  emailsMatch,
  idMatchesReference,
  isTrackKind,
  isTrackingToken,
  normaliseReference,
  orderPlacedMessage,
  orderSummaryLine,
  orderTimeline,
  parseContactProof,
  phoneKey,
  phonesMatch,
  referenceIdRange,
  trackPath,
} from "@/lib/tracking";
import { shortReference } from "@/lib/whatsapp";

const ID = "3f9a12bc-5d4e-4a1b-9c2d-0123456789ab";

describe("references", () => {
  it("normalises what customers type", () => {
    for (const raw of ["3F9A12BC", "3f9a12bc", " 3f9a 12bc ", "#3F9A-12BC"]) {
      expect(normaliseReference(raw), raw).toBe("3F9A12BC");
    }
    for (const raw of ["", "3F9A12B", "3F9A12BCD", "ZZZZZZZZ", null, 42, "x".repeat(100)]) {
      expect(normaliseReference(raw), String(raw)).toBeNull();
    }
  });

  it("matches the shortReference shown on confirmations", () => {
    const reference = shortReference(ID);
    expect(reference).toBe("3F9A12BC");
    expect(idMatchesReference(ID, reference)).toBe(true);
    expect(idMatchesReference(ID.replace("3f9a12bc", "3f9a12bd"), reference)).toBe(false);
  });

  it("produces an id range that contains exactly the ids with that prefix", () => {
    const { gte, lte } = referenceIdRange("3F9A12BC");
    expect(gte).toBe("3f9a12bc-0000-0000-0000-000000000000");
    expect(lte).toBe("3f9a12bc-ffff-ffff-ffff-ffffffffffff");
    expect(ID >= gte && ID <= lte).toBe(true);
    expect("3f9a12bd-0000-4000-8000-000000000000" <= lte).toBe(false);
  });
});

describe("phone and email matching", () => {
  it("compares phone numbers by their last 10 digits", () => {
    expect(phoneKey("0300 1234567")).toBe("3001234567");
    expect(phoneKey("+92 300 1234567")).toBe("3001234567");
    expect(phoneKey("0092-300-1234567")).toBe("3001234567");
    expect(phoneKey("3001234567")).toBe("3001234567");
    expect(phoneKey("12345")).toBeNull();
    expect(phoneKey(null)).toBeNull();

    expect(phonesMatch("0300-1234567", "+923001234567")).toBe(true);
    expect(phonesMatch("0300 1234567", "0300 1234568")).toBe(false);
    expect(phonesMatch("", "")).toBe(false);
  });

  it("compares emails case-insensitively and never matches empty values", () => {
    expect(emailsMatch(" Ayesha@Example.com ", "ayesha@example.com")).toBe(true);
    expect(emailsMatch("a@example.com", "b@example.com")).toBe(false);
    expect(emailsMatch("", "")).toBe(false);
    expect(emailsMatch("a@example.com", null)).toBe(false);
  });

  it("reads the phone-or-email box", () => {
    expect(parseContactProof("Ayesha@Example.com")).toEqual({ type: "email", value: "ayesha@example.com" });
    expect(parseContactProof("+92 300 1234567")).toEqual({ type: "phone", value: "+92 300 1234567" });
    for (const raw of ["", "not an email@", "abc", "12345", null, 7]) {
      expect(parseContactProof(raw), String(raw)).toBeNull();
    }
  });

  it("checks a proof against the stored contact details", () => {
    const stored = { phone: "0300 1234567", email: "ayesha@example.com" };
    expect(contactMatches({ type: "phone", value: "+923001234567" }, stored)).toBe(true);
    expect(contactMatches({ type: "email", value: "AYESHA@example.com" }, stored)).toBe(true);
    expect(contactMatches({ type: "email", value: "other@example.com" }, stored)).toBe(false);
    // A phone proof never matches on the email column, and vice versa.
    expect(contactMatches({ type: "phone", value: "0300 1234567" }, { email: "ayesha@example.com" })).toBe(false);
  });
});

describe("tokens and paths", () => {
  it("accepts only uuid tokens and known kinds", () => {
    expect(isTrackingToken(ID)).toBe(true);
    expect(isTrackingToken("not-a-token")).toBe(false);
    expect(isTrackingToken(ID.replace(/-/g, ""))).toBe(false);
    expect(isTrackKind("order")).toBe(true);
    expect(isTrackKind("custom")).toBe(true);
    expect(isTrackKind("booking")).toBe(true);
    expect(isTrackKind("admin")).toBe(false);
    expect(trackPath("order", ID.toUpperCase())).toBe(`/track/order/${ID}`);
  });
});

describe("wording", () => {
  it("formats compact rupee amounts", () => {
    expect(compactPrice(900000)).toBe("PKR 9,000");
    expect(compactPrice(450050)).toBe("PKR 4,500.50");
    expect(compactPrice(0)).toBe("PKR 0");
    expect(compactPrice(123456789)).toBe("PKR 1,234,567.89");
  });

  it("writes the order summary and WhatsApp message", () => {
    expect(orderSummaryLine(2, 900000)).toBe("2 sets · PKR 9,000");
    expect(orderSummaryLine(1, null)).toBe("1 set · price to confirm");
    expect(orderPlacedMessage({ reference: "3F9A12BC", quantity: 2, totalMinor: 900000, name: "Ayesha Khan" })).toBe(
      "Hi Fufs! I just placed order 3F9A12BC (2 sets, PKR 9,000). Name: Ayesha.",
    );
  });
});

describe("timelines", () => {
  it("walks an order through its steps", () => {
    const requested = orderTimeline("requested");
    expect(requested.steps.map((step) => step.state)).toEqual(["current", "upcoming", "upcoming", "upcoming", "upcoming"]);
    expect(orderTimeline("pending_payment").steps[0].state).toBe("current");

    const shipped = orderTimeline("shipped");
    expect(shipped.steps.map((step) => step.state)).toEqual(["done", "done", "done", "current", "upcoming"]);
    expect(shipped.finished).toBe(false);

    const delivered = orderTimeline("completed");
    expect(delivered.finished).toBe(true);
    expect(delivered.steps.at(-1)).toMatchObject({ state: "current", tone: "success" });
  });

  it("shows a cancelled order as cancelled", () => {
    const cancelled = orderTimeline("cancelled");
    expect(cancelled.tone).toBe("danger");
    expect(cancelled.steps.at(-1)).toMatchObject({ label: "Cancelled", tone: "danger" });
  });

  it("maps custom request and booking statuses", () => {
    expect(customTimeline("pending_review").steps[0].state).toBe("current");
    expect(customTimeline("in_review").steps[1].state).toBe("current");
    expect(customTimeline("accepted").tone).toBe("success");
    expect(customTimeline("declined").tone).toBe("danger");
    expect(bookingTimeline("pending_review").steps[0].state).toBe("current");
    expect(bookingTimeline("confirmed").tone).toBe("success");
    expect(bookingTimeline("declined").tone).toBe("danger");
  });
});

describe("calendar file", () => {
  it("converts Lahore time to UTC and escapes text", () => {
    const file = bookingCalendarFile({
      uid: "booking-3F9A12BC",
      date: "2026-12-04",
      time: "14:30",
      minutes: 90,
      title: "Nails by Fufs",
      location: "Sector M, DHA Phase 5, Lahore",
      now: new Date("2026-12-01T00:00:00Z"),
    });
    expect(file).not.toBeNull();
    expect(file).toContain("DTSTART:20261204T093000Z");
    expect(file).toContain("DTEND:20261204T110000Z");
    expect(file).toContain("LOCATION:Sector M\\, DHA Phase 5\\, Lahore");
    expect(file).toContain("\r\n");
  });

  it("refuses unreadable dates and times", () => {
    const base = { uid: "x", minutes: 60, title: "t", location: "" };
    expect(bookingCalendarFile({ ...base, date: "2026-13-01", time: "10:00" })).toBeNull();
    expect(bookingCalendarFile({ ...base, date: "2026-12-01", time: "25:00" })).toBeNull();
  });
});
