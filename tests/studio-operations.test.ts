import { describe, expect, it } from "vitest";

import {
  ADMIN_NOTE_MAX,
  APPOINTMENT_STATUSES,
  CUSTOM_ORDER_STATUSES,
  appointmentNextStatuses,
  canTransitionAppointment,
  canTransitionCustomOrder,
  customOrderNextStatuses,
  describeSlot,
  findSlotConflicts,
  isAppointmentStatus,
  isCustomOrderStatus,
  normalizeAdminNote,
  CUSTOM_ORDER_ACTIONS,
  extractWhatsAppFromNotes,
  parseNeededBy,
} from "@/lib/admin/lifecycle";
import {
  ORDER_TEMPLATES,
  customMessage,
  emailLink,
  instagramDmLink,
  orderMessage,
  orderTemplateForStatus,
  telLink,
  whatsAppShareLink,
} from "@/lib/admin/message-templates";
import { greeting, humanDateTime, relativeDay, startOfLahoreMonth, timeAgo } from "@/lib/admin/human-time";
import { ORDER_STATUSES } from "@/lib/order-status";

describe("custom order lifecycle", () => {
  it("offers exactly the review, accept and decline states", () => {
    expect([...CUSTOM_ORDER_STATUSES]).toEqual(["pending_review", "in_review", "accepted", "declined"]);
    expect(isCustomOrderStatus("accepted")).toBe(true);
    expect(isCustomOrderStatus("paid")).toBe(false);
    expect(isCustomOrderStatus(undefined)).toBe(false);
  });

  it("allows the decisions the workflow justifies", () => {
    expect(canTransitionCustomOrder("pending_review", "in_review")).toBe(true);
    expect(canTransitionCustomOrder("pending_review", "accepted")).toBe(true);
    expect(canTransitionCustomOrder("pending_review", "declined")).toBe(true);
    expect(canTransitionCustomOrder("in_review", "accepted")).toBe(true);
    expect(canTransitionCustomOrder("in_review", "declined")).toBe(true);
  });

  it("reopens a mistaken decision through review rather than switching it directly", () => {
    expect(canTransitionCustomOrder("accepted", "in_review")).toBe(true);
    expect(canTransitionCustomOrder("declined", "in_review")).toBe(true);
    expect(canTransitionCustomOrder("accepted", "declined")).toBe(false);
    expect(canTransitionCustomOrder("declined", "accepted")).toBe(false);
  });

  it("refuses no-op and unknown transitions", () => {
    expect(canTransitionCustomOrder("pending_review", "pending_review")).toBe(false);
    expect(canTransitionCustomOrder("accepted", "accepted")).toBe(false);
    expect(canTransitionCustomOrder("paid", "accepted")).toBe(false);
    expect(canTransitionCustomOrder("pending_review", "shipped" as never)).toBe(false);
    expect(customOrderNextStatuses("accepted")).toEqual(["in_review"]);
    expect(customOrderNextStatuses("nonsense")).toEqual([]);
  });
});

describe("appointment lifecycle", () => {
  it("offers exactly the review, confirm and decline states", () => {
    expect([...APPOINTMENT_STATUSES]).toEqual(["pending_review", "confirmed", "declined"]);
    expect(isAppointmentStatus("confirmed")).toBe(true);
    expect(isAppointmentStatus("completed")).toBe(false);
  });

  it("lets a pending request be confirmed or declined", () => {
    expect(canTransitionAppointment("pending_review", "confirmed")).toBe(true);
    expect(canTransitionAppointment("pending_review", "declined")).toBe(true);
    expect(canTransitionAppointment("pending_review", "pending_review")).toBe(false);
  });

  it("lets a decision be undone back to review, not flipped to the other decision", () => {
    expect(canTransitionAppointment("confirmed", "pending_review")).toBe(true);
    expect(canTransitionAppointment("confirmed", "declined")).toBe(true);
    expect(canTransitionAppointment("declined", "pending_review")).toBe(true);
    expect(canTransitionAppointment("declined", "confirmed")).toBe(false);
    expect(appointmentNextStatuses("pending_review")).toEqual(["confirmed", "declined"]);
  });
});

describe("appointment slot conflicts", () => {
  const confirmed = {
    id: "11111111-1111-4111-8111-111111111111",
    preferred_date: "2026-12-01",
    preferred_time: "14:30",
    status: "confirmed",
    name: "Confirmed Person",
  };
  const target = { id: "22222222-2222-4222-8222-222222222222", preferred_date: "2026-12-01", preferred_time: "14:30" };

  it("reports a confirmed appointment in the same slot", () => {
    const conflicts = findSlotConflicts([confirmed], target);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].name).toBe("Confirmed Person");
  });

  it("ignores pending and declined rows, other slots and the target itself", () => {
    expect(findSlotConflicts([{ ...confirmed, status: "pending_review" }], target)).toHaveLength(0);
    expect(findSlotConflicts([{ ...confirmed, status: "declined" }], target)).toHaveLength(0);
    expect(findSlotConflicts([{ ...confirmed, preferred_time: "15:00" }], target)).toHaveLength(0);
    expect(findSlotConflicts([{ ...confirmed, preferred_date: "2026-12-02" }], target)).toHaveLength(0);
    expect(findSlotConflicts([confirmed], { ...target, id: confirmed.id })).toHaveLength(0);
  });

  it("reports every conflicting appointment so the admin can resolve them", () => {
    const second = {
      id: "33333333-3333-4333-8333-333333333333",
      preferred_date: "2026-12-01",
      preferred_time: "14:30",
      status: "confirmed",
      name: "Second Person",
    };
    const conflicts = findSlotConflicts([confirmed, second], target);
    expect(conflicts.map((row) => row.name)).toEqual(["Confirmed Person", "Second Person"]);
  });

  it("returns nothing when there is no confirmed appointment at that slot", () => {
    expect(findSlotConflicts([], target)).toHaveLength(0);
  });

  it("describes a slot unambiguously", () => {
    expect(describeSlot("2026-12-01", "14:30")).toBe("2026-12-01 at 14:30");
  });
});

describe("admin note", () => {
  it("trims, nulls empties and caps the length", () => {
    expect(normalizeAdminNote("  called customer  ")).toBe("called customer");
    expect(normalizeAdminNote("   ")).toBeNull();
    expect(normalizeAdminNote("")).toBeNull();
    expect(normalizeAdminNote(undefined)).toBeNull();
    expect(normalizeAdminNote(42)).toBeNull();
    expect(normalizeAdminNote("n".repeat(ADMIN_NOTE_MAX + 500))).toHaveLength(ADMIN_NOTE_MAX);
  });
});

/* -------------------------------------------------------------------------- */
/* Simplified studio: one-tap buttons, messages and human dates               */
/* -------------------------------------------------------------------------- */

describe("custom request buttons", () => {
  it("only offers moves the lifecycle allows", () => {
    for (const [from, actions] of Object.entries(CUSTOM_ORDER_ACTIONS)) {
      for (const action of actions) expect(canTransitionCustomOrder(from, action.to)).toBe(true);
    }
    expect(CUSTOM_ORDER_ACTIONS.pending_review.map((action) => action.label)).toEqual(["Accept", "Mark reviewing", "Decline"]);
  });
});

describe("needed-by dates and WhatsApp numbers in custom requests", () => {
  it("reads the date the form stores in words, and ISO dates", () => {
    expect(parseNeededBy("Sunday 20 December 2026")).toBe("2026-12-20");
    expect(parseNeededBy("5 Jan 2027")).toBe("2027-01-05");
    expect(parseNeededBy("2026-12-04")).toBe("2026-12-04");
  });

  it("leaves free text alone", () => {
    expect(parseNeededBy("Wedding weekend")).toBeNull();
    expect(parseNeededBy("")).toBeNull();
    expect(parseNeededBy(null)).toBeNull();
    expect(parseNeededBy("40 December 2026")).toBeNull();
  });

  it("finds the WhatsApp line the custom form appends to the notes", () => {
    expect(extractWhatsAppFromNotes("Keep it subtle.\n\nWhatsApp: 0301 2223334")).toBe("0301 2223334");
    expect(extractWhatsAppFromNotes("WhatsApp: +92 300 1234567")).toBe("+92 300 1234567");
    expect(extractWhatsAppFromNotes("No number here")).toBeNull();
    expect(extractWhatsAppFromNotes(null)).toBeNull();
  });
});

describe("order messages", () => {
  const context = {
    customerName: "Ayesha Khan",
    reference: "3F9A12BC",
    total: "PKR 4500.00",
    paymentInstructions: "JazzCash 0300 1234567",
    courier: "TCS",
    trackingNumber: "TCS123",
    trackingUrl: "https://example.test/track/order/abc",
    signature: "Fufs",
  };

  it("has a template for every status", () => {
    const ids = ORDER_TEMPLATES.map((template) => template.id);
    for (const status of ORDER_STATUSES) expect(ids).toContain(orderTemplateForStatus(status));
  });

  it("puts the total, payment instructions and tracking link in the confirmation", () => {
    const text = orderMessage("confirmed", context);
    expect(text).toContain("Hi Ayesha!");
    expect(text).toContain("PKR 4500.00");
    expect(text).toContain("JazzCash 0300 1234567");
    expect(text).toContain("https://example.test/track/order/abc");
    expect(text).toMatch(/Fufs$/);
  });

  it("never invents a total that is not set", () => {
    const text = orderMessage("confirmed", { ...context, total: null, paymentInstructions: "" });
    expect(text).not.toContain("PKR");
    expect(text).toContain("I'll send you the total");
  });

  it("names the courier and tracking number when shipped", () => {
    const text = orderMessage("shipped", context);
    expect(text).toContain("Courier: TCS");
    expect(text).toContain("Tracking number: TCS123");
    expect(orderMessage("shipped", { ...context, courier: null, trackingNumber: null })).not.toContain("Courier");
  });

  it("mentions the needed-by date for custom requests when given", () => {
    expect(customMessage("accepted", { customerName: "Maryam", neededBy: "Saturday 5 December 2026", signature: "Fufs", trackingUrl: null }))
      .toContain("ready for Saturday 5 December 2026");
  });
});

describe("message links", () => {
  it("builds safe share, email, Instagram and phone links", () => {
    expect(whatsAppShareLink("Hi there")).toBe("https://wa.me/?text=Hi%20there");
    expect(emailLink("a@example.test", "Hello", "Body text")).toBe("mailto:a@example.test?subject=Hello&body=Body%20text");
    expect(emailLink("not an email", "x", "y")).toBeNull();
    expect(instagramDmLink("@nails.by_fufs")).toBe("https://ig.me/m/nails.by_fufs");
    expect(instagramDmLink("https://instagram.com/nailsbyfufs/")).toBe("https://ig.me/m/nailsbyfufs");
    expect(instagramDmLink("bad handle!")).toBeNull();
    expect(telLink("0300 123-4567")).toBe("tel:03001234567");
    expect(telLink("")).toBeNull();
  });
});

describe("human dates on the Lahore clock", () => {
  // 2026-12-01 15:40 UTC is 8:40 pm in Lahore.
  const now = new Date("2026-12-01T15:40:00Z");

  it("says today, yesterday or the date", () => {
    expect(humanDateTime(new Date("2026-12-01T10:40:00Z"), now)).toBe("Today 3:40 pm");
    expect(humanDateTime(new Date("2026-11-30T04:00:00Z"), now)).toBe("Yesterday 9 am");
    expect(humanDateTime(new Date("2026-11-10T04:00:00Z"), now)).toBe("10 Nov, 9 am");
  });

  it("uses the Lahore day boundary, not UTC", () => {
    // 20:30 UTC on 30 Nov is already 1:30 am on 1 Dec in Lahore.
    expect(humanDateTime(new Date("2026-11-30T20:30:00Z"), now)).toBe("Today 1:30 am");
  });

  it("counts time ago in plain words", () => {
    expect(timeAgo(new Date("2026-12-01T15:39:30Z"), now)).toBe("just now");
    expect(timeAgo(new Date("2026-12-01T15:35:00Z"), now)).toBe("5 min ago");
    expect(timeAgo(new Date("2026-12-01T12:40:00Z"), now)).toBe("3 hours ago");
    expect(timeAgo(new Date("2026-11-30T12:00:00Z"), now)).toBe("yesterday");
    expect(timeAgo(new Date("2026-11-28T12:00:00Z"), now)).toBe("3 days ago");
  });

  it("greets by the Lahore hour and finds the month start", () => {
    expect(greeting(now)).toBe("Good evening");
    expect(greeting(new Date("2026-12-01T04:00:00Z"))).toBe("Good morning");
    expect(startOfLahoreMonth(now).toISOString()).toBe("2026-11-30T19:00:00.000Z");
    expect(relativeDay("2026-12-02", "2026-12-01")).toBe("Tomorrow");
    expect(relativeDay("2026-12-04", "2026-12-01")).toBe("Fri 4 Dec");
  });
});
