/**
 * Studio availability — opening hours, days off and the open slots they produce.
 *
 * The owner sets her week once (which days, what hours, how long an
 * appointment takes) and blocks out individual dates. Customers then pick from
 * real open times instead of guessing, and a time someone else already has
 * confirmed simply is not offered.
 *
 * Stored as the `studio.booking` site-content document (see
 * site-content-schema.ts). Pure module: safe in server and client code.
 *
 * All dates are calendar dates in Lahore ("YYYY-MM-DD") and all times are
 * 24-hour "HH:mm" — the same formats `appointment_requests` already stores.
 */

export const STUDIO_TIME_ZONE = "Asia/Karachi";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export interface DayHours {
  open: boolean;
  /** "HH:mm" */
  start: string;
  /** "HH:mm" — the last appointment must end by this time. */
  end: string;
}

export interface BookingSettings {
  /** When false, the booking page explains that booking is paused. */
  enabled: boolean;
  /** Length of one appointment, in minutes. */
  slotMinutes: number;
  /** Index 0 = Sunday … 6 = Saturday. Always 7 entries. */
  week: DayHours[];
  /** Minimum notice before an appointment, in hours. */
  minNoticeHours: number;
  /** How far ahead customers may book, in days. */
  maxDaysAhead: number;
  /** Dates the studio is closed ("YYYY-MM-DD"), e.g. holidays. */
  closedDates: string[];
  /** Shown on the booking page and in confirmations. */
  location: string;
  /** Optional short note shown above the calendar. */
  note: string;
}

export const DEFAULT_BOOKING_SETTINGS: BookingSettings = {
  enabled: true,
  slotMinutes: 90,
  week: [
    { open: false, start: "12:00", end: "20:00" },
    { open: true, start: "12:00", end: "20:00" },
    { open: true, start: "12:00", end: "20:00" },
    { open: true, start: "12:00", end: "20:00" },
    { open: true, start: "12:00", end: "20:00" },
    { open: true, start: "12:00", end: "20:00" },
    { open: true, start: "12:00", end: "20:00" },
  ],
  minNoticeHours: 24,
  maxDaysAhead: 45,
  closedDates: [],
  location: "Sector M, DHA Phase 5, Lahore",
  note: "",
};

export const SLOT_MINUTE_OPTIONS = [30, 45, 60, 75, 90, 120, 150, 180] as const;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isTime(value: unknown): value is string {
  return typeof value === "string" && TIME_PATTERN.test(value);
}

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function fromMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Validates an untrusted document into settings, falling back field by field. */
export function parseBookingSettings(value: unknown): BookingSettings {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const fallback = DEFAULT_BOOKING_SETTINGS;
  const rawWeek = Array.isArray(raw.week) ? raw.week : [];
  const week = fallback.week.map((day, index) => {
    const entry = rawWeek[index] && typeof rawWeek[index] === "object" ? (rawWeek[index] as Record<string, unknown>) : {};
    const start = isTime(entry.start) ? entry.start : day.start;
    let end = isTime(entry.end) ? entry.end : day.end;
    if (toMinutes(end) <= toMinutes(start)) end = day.end;
    return { open: typeof entry.open === "boolean" ? entry.open : day.open, start, end };
  });
  const closedDates = Array.isArray(raw.closedDates)
    ? [...new Set(raw.closedDates.filter(isDate))].sort().slice(0, 366)
    : fallback.closedDates;
  const text = (input: unknown, fb: string, max: number) =>
    typeof input === "string" ? input.trim().slice(0, max) : fb;

  return {
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : fallback.enabled,
    slotMinutes: clampInt(raw.slotMinutes, 15, 480, fallback.slotMinutes),
    week,
    minNoticeHours: clampInt(raw.minNoticeHours, 0, 24 * 14, fallback.minNoticeHours),
    maxDaysAhead: clampInt(raw.maxDaysAhead, 1, 180, fallback.maxDaysAhead),
    closedDates,
    location: text(raw.location, fallback.location, 200),
    note: text(raw.note, fallback.note, 300),
  };
}

/* -------------------------------------------------------------------------- */
/* Lahore clock                                                                */
/* -------------------------------------------------------------------------- */

const lahoreParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: STUDIO_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** The current date and minute-of-day in Lahore. */
export function studioNow(now: Date = new Date()): { date: string; minutes: number } {
  const parts = lahoreParts.formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** Adds whole days to a "YYYY-MM-DD" date. */
export function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday for a calendar date. */
export function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** Whole days from `from` to `to` (both "YYYY-MM-DD"). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/* -------------------------------------------------------------------------- */
/* Slots                                                                       */
/* -------------------------------------------------------------------------- */

/** Every start time the studio offers on that weekday, ignoring bookings. */
export function slotsForDay(settings: BookingSettings, date: string): string[] {
  const day = settings.week[weekdayOf(date)];
  if (!day?.open) return [];
  const start = toMinutes(day.start);
  const end = toMinutes(day.end);
  const step = Math.max(15, settings.slotMinutes);
  const slots: string[] = [];
  for (let t = start; t + step <= end; t += step) slots.push(fromMinutes(t));
  return slots;
}

export interface DayAvailability {
  date: string;
  /** Open start times still free. */
  slots: string[];
  /** Why the day has no slots, for a calm explanation. */
  reason?: "closed" | "past" | "full" | "too-soon" | "too-far";
}

/**
 * Open slots for one day.
 *
 * `taken` is the set of "YYYY-MM-DD HH:mm" keys already confirmed. A slot is
 * withheld when it is taken, inside the minimum notice, or overlaps a confirmed
 * appointment that started at an off-grid time.
 */
export function availabilityForDay(
  settings: BookingSettings,
  date: string,
  taken: ReadonlySet<string>,
  now: Date = new Date(),
): DayAvailability {
  const today = studioNow(now);
  const ahead = daysBetween(today.date, date);
  if (ahead < 0) return { date, slots: [], reason: "past" };
  if (ahead > settings.maxDaysAhead) return { date, slots: [], reason: "too-far" };
  if (settings.closedDates.includes(date)) return { date, slots: [], reason: "closed" };

  const all = slotsForDay(settings, date);
  if (all.length === 0) return { date, slots: [], reason: "closed" };

  const earliest = today.minutes + settings.minNoticeHours * 60 - ahead * 24 * 60;
  const takenStarts = [...taken]
    .filter((key) => key.startsWith(`${date} `))
    .map((key) => toMinutes(key.slice(11)));
  const length = settings.slotMinutes;

  const slots = all.filter((slot) => {
    const start = toMinutes(slot);
    if (start < earliest) return false;
    return !takenStarts.some((other) => start < other + length && other < start + length);
  });

  if (slots.length > 0) return { date, slots };
  const anyAfterNotice = all.some((slot) => toMinutes(slot) >= earliest);
  return { date, slots: [], reason: anyAfterNotice ? "full" : "too-soon" };
}

/** Availability for every date from today through `maxDaysAhead`. */
export function availabilityCalendar(
  settings: BookingSettings,
  taken: ReadonlySet<string>,
  now: Date = new Date(),
): DayAvailability[] {
  const { date: today } = studioNow(now);
  const days: DayAvailability[] = [];
  for (let offset = 0; offset <= settings.maxDaysAhead; offset += 1) {
    days.push(availabilityForDay(settings, addDays(today, offset), taken, now));
  }
  return days;
}

/** "YYYY-MM-DD HH:mm" — the key used for `taken`. */
export function slotKey(date: string, time: string): string {
  return `${date} ${time}`;
}

/* -------------------------------------------------------------------------- */
/* Formatting                                                                  */
/* -------------------------------------------------------------------------- */

/** "14:30" → "2:30 pm" */
export function formatTime(time: string): string {
  if (!isTime(time)) return time;
  const minutes = toMinutes(time);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour} ${suffix}` : `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** "2026-12-04" → "Friday 4 December" (or with year when `withYear`). */
export function formatDate(date: string, options: { withYear?: boolean; short?: boolean } = {}): string {
  if (!isDate(date)) return date;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: options.short ? "short" : "long",
    day: "numeric",
    month: options.short ? "short" : "long",
    ...(options.withYear ? { year: "numeric" } : {}),
  }).format(new Date(`${date}T00:00:00Z`));
}

/** 90 → "1 hr 30 min", 45 → "45 min", 120 → "2 hrs". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = h === 0 ? "" : h === 1 ? "1 hr" : `${h} hrs`;
  if (!hours) return `${m} min`;
  return m === 0 ? hours : `${hours} ${m} min`;
}

/** Minimum notice in plain words: 0 → "no notice", 3 → "3 hours", 48 → "2 days". */
export function formatNotice(hours: number): string {
  if (hours <= 0) return "no notice";
  if (hours % 24 === 0) return hours === 24 ? "1 day" : `${hours / 24} days`;
  return hours === 1 ? "1 hour" : `${hours} hours`;
}

/** "Today", "Tomorrow", or "Friday 4 December". */
export function relativeDayLabel(date: string, today: string, options: { short?: boolean } = {}): string {
  const ahead = daysBetween(today, date);
  if (ahead === 0) return "Today";
  if (ahead === 1) return "Tomorrow";
  if (ahead === -1) return "Yesterday";
  return formatDate(date, { short: options.short, withYear: date.slice(0, 4) !== today.slice(0, 4) });
}
