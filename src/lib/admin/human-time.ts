/**
 * Human dates for the studio's screens, always on the Lahore clock.
 *
 * The owner reads "Today 3:40 pm" and "2 days ago", never an ISO string or a
 * date in the server's own time zone. Pure functions with an injectable `now`
 * so they can be tested without faking timers.
 */

export const STUDIO_TZ = "Asia/Karachi";

const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: STUDIO_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Calendar date ("YYYY-MM-DD") and minute of day of an instant, in Lahore. */
export function lahoreParts(value: Date): { date: string; hour: number; minute: number } {
  const parts = partsFormatter.formatToParts(value);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")),
    minute: Number(get("minute")),
  };
}

function dayDifference(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** "3:40 pm", "9 am" */
export function clockTime(value: Date): string {
  const { hour, minute } = lahoreParts(value);
  const suffix = hour >= 12 ? "pm" : "am";
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return minute === 0 ? `${h} ${suffix}` : `${h}:${String(minute).padStart(2, "0")} ${suffix}`;
}

/** "24 Nov", or "24 Nov 2025" when it is not this year. */
export function shortDay(value: Date, now: Date = new Date()): string {
  const sameYear = lahoreParts(value).date.slice(0, 4) === lahoreParts(now).date.slice(0, 4);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: STUDIO_TZ,
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(value);
}

/** "Today 3:40 pm", "Yesterday 9 am", "Mon 3:40 pm" (this week), "24 Nov, 3:40 pm". */
export function humanDateTime(value: Date, now: Date = new Date()): string {
  const days = dayDifference(lahoreParts(value).date, lahoreParts(now).date);
  const time = clockTime(value);
  if (days === 0) return `Today ${time}`;
  if (days === 1) return `Yesterday ${time}`;
  if (days > 1 && days < 7) {
    const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: STUDIO_TZ, weekday: "short" }).format(value);
    return `${weekday} ${time}`;
  }
  return `${shortDay(value, now)}, ${time}`;
}

/** "just now", "5 min ago", "3 hours ago", "yesterday", "4 days ago", "24 Nov". */
export function timeAgo(value: Date, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.round((now.getTime() - value.getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  const days = dayDifference(lahoreParts(value).date, lahoreParts(now).date);
  if (days === 0) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  return shortDay(value, now);
}

/** "Good morning" / "Good afternoon" / "Good evening", by the Lahore clock. */
export function greeting(now: Date = new Date()): string {
  const { hour } = lahoreParts(now);
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Midnight at the start of this Lahore month, as an instant (Lahore is UTC+5, no DST). */
export function startOfLahoreMonth(now: Date = new Date()): Date {
  const { date } = lahoreParts(now);
  return new Date(`${date.slice(0, 7)}-01T00:00:00+05:00`);
}

/** "November" */
export function monthName(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: STUDIO_TZ, month: "long" }).format(now);
}

/**
 * A calendar date ("YYYY-MM-DD") relative to today: "Today", "Tomorrow",
 * "Fri 5 Dec". Used for appointments and needed-by dates.
 */
export function relativeDay(date: string, today: string): string {
  const days = dayDifference(today, date);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  const value = new Date(`${date}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(date.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  }).format(value);
}

/** Whole days from `today` to `date` (both "YYYY-MM-DD"). */
export function daysUntil(date: string, today: string): number {
  return dayDifference(today, date);
}
