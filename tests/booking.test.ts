import { describe, expect, it } from "vitest";

import {
  BOOKING_PAUSED_MESSAGE,
  DAY_UNAVAILABLE_MESSAGE,
  SLOT_TAKEN_MESSAGE,
  checkRequestedSlot,
} from "@/lib/appointment-validation";
import { bookingMessage, bookingMessages, suggestedBookingMessage } from "@/lib/admin/booking-messages";
import {
  DEFAULT_BOOKING_SETTINGS,
  availabilityCalendar,
  availabilityForDay,
  formatDuration,
  formatNotice,
  parseBookingSettings,
  relativeDayLabel,
  slotKey,
  type BookingSettings,
} from "@/lib/booking";

/** 09:00 in Lahore (UTC+5) on Tuesday 1 December 2026. */
const NOW = new Date("2026-12-01T04:00:00Z");

const settings = (patch: Partial<BookingSettings> = {}): BookingSettings => ({
  ...DEFAULT_BOOKING_SETTINGS,
  slotMinutes: 60,
  minNoticeHours: 0,
  maxDaysAhead: 30,
  week: DEFAULT_BOOKING_SETTINGS.week.map((_, index) => ({
    open: index !== 0, // closed Sundays
    start: "12:00",
    end: "16:00",
  })),
  ...patch,
});

const none = new Set<string>();

describe("availabilityForDay", () => {
  it("offers every slot that fits inside the day's hours", () => {
    expect(availabilityForDay(settings(), "2026-12-02", none, NOW)).toEqual({
      date: "2026-12-02",
      slots: ["12:00", "13:00", "14:00", "15:00"],
    });
  });

  it("does not offer a slot that would run past closing time", () => {
    const day = availabilityForDay(settings({ slotMinutes: 90 }), "2026-12-02", none, NOW);
    expect(day.slots).toEqual(["12:00", "13:30"]);
  });

  it("is closed on a weekday that is switched off", () => {
    // 6 December 2026 is a Sunday.
    expect(availabilityForDay(settings(), "2026-12-06", none, NOW)).toEqual({
      date: "2026-12-06",
      slots: [],
      reason: "closed",
    });
  });

  it("is closed on a day off", () => {
    const day = availabilityForDay(settings({ closedDates: ["2026-12-02"] }), "2026-12-02", none, NOW);
    expect(day.reason).toBe("closed");
    expect(day.slots).toEqual([]);
  });

  it("rejects days in the past", () => {
    expect(availabilityForDay(settings(), "2026-11-30", none, NOW).reason).toBe("past");
  });

  it("rejects days beyond how far ahead customers may book", () => {
    expect(availabilityForDay(settings({ maxDaysAhead: 7 }), "2026-12-08", none, NOW).slots).toHaveLength(4);
    expect(availabilityForDay(settings({ maxDaysAhead: 7 }), "2026-12-09", none, NOW).reason).toBe("too-far");
  });

  it("applies the minimum notice, including across days", () => {
    // 09:00 now + 4 hours → 13:00 is the earliest start today.
    expect(availabilityForDay(settings({ minNoticeHours: 4 }), "2026-12-01", none, NOW).slots).toEqual([
      "13:00",
      "14:00",
      "15:00",
    ]);
    // 24 hours' notice: tomorrow from 09:00, so all of tomorrow is fine…
    expect(availabilityForDay(settings({ minNoticeHours: 24 }), "2026-12-02", none, NOW).slots).toHaveLength(4);
    // …but nothing is left today.
    expect(availabilityForDay(settings({ minNoticeHours: 24 }), "2026-12-01", none, NOW)).toEqual({
      date: "2026-12-01",
      slots: [],
      reason: "too-soon",
    });
    // 30 hours' notice: tomorrow before 15:00 is too soon.
    expect(availabilityForDay(settings({ minNoticeHours: 30 }), "2026-12-02", none, NOW).slots).toEqual(["15:00"]);
  });

  it("removes confirmed slots and anything overlapping an off-grid booking", () => {
    const taken = new Set([slotKey("2026-12-02", "12:00"), slotKey("2026-12-02", "14:30")]);
    // 14:30–15:30 overlaps both 14:00 and 15:00.
    expect(availabilityForDay(settings(), "2026-12-02", taken, NOW).slots).toEqual(["13:00"]);
  });

  it("ignores bookings on other days", () => {
    const taken = new Set([slotKey("2026-12-03", "12:00")]);
    expect(availabilityForDay(settings(), "2026-12-02", taken, NOW).slots).toHaveLength(4);
  });

  it("reports a day with every slot taken as full", () => {
    const taken = new Set(["12:00", "13:00", "14:00", "15:00"].map((time) => slotKey("2026-12-02", time)));
    expect(availabilityForDay(settings(), "2026-12-02", taken, NOW)).toEqual({
      date: "2026-12-02",
      slots: [],
      reason: "full",
    });
  });

  it("uses the Lahore date, not the server's", () => {
    // 20:30 UTC on 1 December is already 01:30 on 2 December in Lahore.
    const lateNight = new Date("2026-12-01T20:30:00Z");
    expect(availabilityForDay(settings(), "2026-12-01", none, lateNight).reason).toBe("past");
  });
});

describe("availabilityCalendar", () => {
  it("covers today through the last bookable day", () => {
    const days = availabilityCalendar(settings({ maxDaysAhead: 10 }), none, NOW);
    expect(days).toHaveLength(11);
    expect(days[0].date).toBe("2026-12-01");
    expect(days[10].date).toBe("2026-12-11");
  });
});

describe("checkRequestedSlot", () => {
  it("accepts an offered, free slot", () => {
    expect(checkRequestedSlot(settings(), "2026-12-02", "13:00", none, NOW)).toBeNull();
  });

  it("rejects a slot that has just been confirmed for someone else", () => {
    const taken = new Set([slotKey("2026-12-02", "13:00")]);
    expect(checkRequestedSlot(settings(), "2026-12-02", "13:00", taken, NOW)).toBe(SLOT_TAKEN_MESSAGE);
  });

  it("rejects a time that is not on the grid", () => {
    expect(checkRequestedSlot(settings(), "2026-12-02", "13:15", none, NOW)).toBe(SLOT_TAKEN_MESSAGE);
  });

  it("rejects a closed day and paused booking", () => {
    expect(checkRequestedSlot(settings(), "2026-12-06", "13:00", none, NOW)).toBe(DAY_UNAVAILABLE_MESSAGE);
    expect(checkRequestedSlot(settings({ enabled: false }), "2026-12-02", "13:00", none, NOW)).toBe(
      BOOKING_PAUSED_MESSAGE,
    );
  });
});

describe("parseBookingSettings", () => {
  it("falls back to the defaults for junk", () => {
    expect(parseBookingSettings(null)).toEqual(DEFAULT_BOOKING_SETTINGS);
    expect(parseBookingSettings("nope")).toEqual(DEFAULT_BOOKING_SETTINGS);
  });

  it("keeps valid values and repairs invalid ones field by field", () => {
    const parsed = parseBookingSettings({
      enabled: false,
      slotMinutes: 5,
      minNoticeHours: -3,
      maxDaysAhead: 9999,
      week: [{ open: true, start: "10:00", end: "09:00" }, { open: "yes", start: "25:00", end: "18:30" }],
      closedDates: ["2026-12-25", "2026-02-31", "2026-12-25", "2026-12-20", 7],
      location: "  Gulberg, Lahore  ",
      note: 42,
      extra: "ignored",
    });
    expect(parsed.enabled).toBe(false);
    expect(parsed.slotMinutes).toBe(15);
    expect(parsed.minNoticeHours).toBe(0);
    expect(parsed.maxDaysAhead).toBe(180);
    expect(parsed.week).toHaveLength(7);
    // End before start falls back to the default end.
    expect(parsed.week[0]).toEqual({ open: true, start: "10:00", end: DEFAULT_BOOKING_SETTINGS.week[0].end });
    expect(parsed.week[1]).toEqual({
      open: DEFAULT_BOOKING_SETTINGS.week[1].open,
      start: DEFAULT_BOOKING_SETTINGS.week[1].start,
      end: "18:30",
    });
    expect(parsed.closedDates).toEqual(["2026-12-20", "2026-12-25"]);
    expect(parsed.location).toBe("Gulberg, Lahore");
    expect(parsed.note).toBe(DEFAULT_BOOKING_SETTINGS.note);
    expect(parsed).not.toHaveProperty("extra");
  });
});

describe("formatting", () => {
  it("describes lengths and notice in plain words", () => {
    expect(formatDuration(90)).toBe("1 hr 30 min");
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(120)).toBe("2 hrs");
    expect(formatNotice(0)).toBe("no notice");
    expect(formatNotice(24)).toBe("1 day");
    expect(formatNotice(48)).toBe("2 days");
    expect(formatNotice(3)).toBe("3 hours");
  });

  it("labels today and tomorrow", () => {
    expect(relativeDayLabel("2026-12-01", "2026-12-01")).toBe("Today");
    expect(relativeDayLabel("2026-12-02", "2026-12-01")).toBe("Tomorrow");
    expect(relativeDayLabel("2026-12-04", "2026-12-01")).toBe("Friday 4 December");
  });
});

describe("booking messages", () => {
  const input = {
    name: "Ayesha Khan",
    date: "2026-12-04",
    time: "14:00",
    location: "DHA Phase 5, Lahore",
    reference: "3F9A12BC",
    slotMinutes: 90,
  };

  it("writes a friendly, specific confirmation", () => {
    const text = bookingMessage("confirmed", input);
    expect(text).toContain("Hi Ayesha!");
    expect(text).toContain("Friday 4 December at 2 pm");
    expect(text).toContain("DHA Phase 5, Lahore");
    expect(text).toContain("3F9A12BC");
    expect(text).toContain("1 hr 30 min");
  });

  it("invites a declined customer to pick another time", () => {
    expect(bookingMessage("declined", { ...input, bookingUrl: "https://example.test/book-appointment" })).toContain(
      "https://example.test/book-appointment",
    );
    expect(bookingMessage("declined", input)).toContain("on the website");
  });

  it("offers all four messages and suggests the one that fits", () => {
    expect(bookingMessages(input).map((message) => message.id)).toEqual([
      "received",
      "confirmed",
      "declined",
      "reminder",
    ]);
    expect(suggestedBookingMessage("pending_review", false)).toBe("received");
    expect(suggestedBookingMessage("confirmed", false)).toBe("confirmed");
    expect(suggestedBookingMessage("confirmed", true)).toBe("reminder");
    expect(suggestedBookingMessage("declined", false)).toBe("declined");
  });
});
