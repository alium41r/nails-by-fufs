"use client";

import React, { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Info } from "lucide-react";

import {
  addDays,
  formatDate,
  formatNotice,
  weekdayOf,
  type DayAvailability,
} from "@/lib/booking";
import { cn } from "@/lib/utils";

const WEEK_HEADINGS = [
  { short: "M", long: "Monday" },
  { short: "T", long: "Tuesday" },
  { short: "W", long: "Wednesday" },
  { short: "T", long: "Thursday" },
  { short: "F", long: "Friday" },
  { short: "S", long: "Saturday" },
  { short: "S", long: "Sunday" },
];

const monthTitle = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/** Why a day cannot be booked, in one calm sentence. */
export function unavailableReason(
  reason: DayAvailability["reason"],
  rules: { minNoticeHours: number; maxDaysAhead: number },
): string {
  switch (reason) {
    case "past":
      return "This day has passed.";
    case "full":
      return "Fully booked — every time on this day has gone.";
    case "too-soon":
      return rules.minNoticeHours > 0
        ? `Too soon — please book at least ${formatNotice(rules.minNoticeHours)} ahead.`
        : "There are no times left on this day.";
    case "too-far":
      return `Bookings open up to ${rules.maxDaysAhead} days ahead — check back nearer the time.`;
    case "closed":
    default:
      return "The studio is closed on this day.";
  }
}

interface Month {
  key: string;
  /** First of the month, "YYYY-MM-01". */
  first: string;
}

function monthsBetween(from: string, to: string): Month[] {
  const months: Month[] = [];
  let year = Number(from.slice(0, 4));
  let month = Number(from.slice(5, 7));
  const endKey = to.slice(0, 7);
  for (let guard = 0; guard < 24; guard += 1) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    months.push({ key, first: `${key}-01` });
    if (key >= endKey) break;
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

function daysInMonth(first: string): string[] {
  const dates: string[] = [];
  for (let date = first; date.slice(0, 7) === first.slice(0, 7); date = addDays(date, 1)) dates.push(date);
  return dates;
}

/**
 * A month calendar of open days.
 *
 * Every day is a real button, including the unavailable ones, so tapping a
 * greyed-out day explains why it is unavailable instead of silently doing
 * nothing. Arrow keys move between days (one tab stop for the whole grid).
 */
export function BookingCalendar({
  days,
  selected,
  onSelect,
  minNoticeHours,
  maxDaysAhead,
}: {
  days: DayAvailability[];
  selected: string;
  onSelect: (date: string) => void;
  minNoticeHours: number;
  maxDaysAhead: number;
}) {
  const byDate = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);
  const first = days[0]?.date ?? selected;
  const last = days[days.length - 1]?.date ?? selected;
  const months = useMemo(() => monthsBetween(first, last), [first, last]);
  const [monthIndex, setMonthIndex] = useState(() =>
    Math.max(0, months.findIndex((month) => selected.startsWith(month.key))),
  );
  const [note, setNote] = useState<string | null>(null);
  const [focusDate, setFocusDate] = useState(selected);
  const grid = useRef<HTMLDivElement>(null);

  const month = months[Math.min(monthIndex, months.length - 1)];
  const dates = daysInMonth(month.first);
  // Monday-first: Sunday (0) sits in the last column.
  const leading = (weekdayOf(month.first) + 6) % 7;
  const rovingDate = dates.includes(focusDate)
    ? focusDate
    : dates.includes(selected)
      ? selected
      : (dates.find((date) => (byDate.get(date)?.slots.length ?? 0) > 0) ?? dates[0]);

  const describe = (date: string): DayAvailability => {
    const day = byDate.get(date);
    if (day) return day;
    return { date, slots: [], reason: date < first ? "past" : "too-far" };
  };

  const choose = (date: string) => {
    setFocusDate(date);
    const day = describe(date);
    if (day.slots.length > 0) {
      setNote(null);
      onSelect(date);
    } else {
      setNote(`${formatDate(date)}: ${unavailableReason(day.reason, { minNoticeHours, maxDaysAhead })}`);
    }
  };

  const moveFocus = (date: string) => {
    const target = months.findIndex((m) => date.startsWith(m.key));
    if (target === -1) return;
    setMonthIndex(target);
    setFocusDate(date);
    requestAnimationFrame(() => {
      grid.current?.querySelector<HTMLButtonElement>(`[data-date="${date}"]`)?.focus();
    });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, date: string) => {
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const offset = offsets[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    moveFocus(addDays(date, offset));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMonthIndex((index) => Math.max(0, index - 1))}
          disabled={monthIndex === 0}
          aria-label="Previous month"
          className="grid size-11 place-items-center rounded-full border border-border text-foreground transition-colors hover:border-accent/60 hover:text-accent disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <p className="font-display text-xl font-light tracking-tight text-foreground sm:text-2xl" aria-live="polite">
          {monthTitle.format(new Date(`${month.first}T00:00:00Z`))}
        </p>
        <button
          type="button"
          onClick={() => setMonthIndex((index) => Math.min(months.length - 1, index + 1))}
          disabled={monthIndex >= months.length - 1}
          aria-label="Next month"
          className="grid size-11 place-items-center rounded-full border border-border text-foreground transition-colors hover:border-accent/60 hover:text-accent disabled:pointer-events-none disabled:opacity-30"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div ref={grid} className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {WEEK_HEADINGS.map((heading) => (
          <span
            key={heading.long}
            className="pb-1 text-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
          >
            <span aria-hidden="true">{heading.short}</span>
            <span className="sr-only">{heading.long}</span>
          </span>
        ))}
        {Array.from({ length: leading }, (_, index) => (
          <span key={`blank-${index}`} aria-hidden="true" />
        ))}
        {dates.map((date) => {
          const day = describe(date);
          const open = day.slots.length > 0;
          const isSelected = date === selected && open;
          const label = open
            ? `${formatDate(date)}, ${day.slots.length} ${day.slots.length === 1 ? "time" : "times"} free`
            : `${formatDate(date)}, unavailable`;
          return (
            <button
              key={date}
              type="button"
              data-date={date}
              tabIndex={date === rovingDate ? 0 : -1}
              aria-label={label}
              aria-pressed={isSelected}
              aria-disabled={!open}
              onClick={() => choose(date)}
              onKeyDown={(event) => onKeyDown(event, date)}
              className={cn(
                "relative flex h-11 flex-col items-center justify-center rounded-xl text-sm tabular-nums transition-colors sm:h-12",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                isSelected
                  ? "bg-accent font-semibold text-accent-foreground shadow-soft"
                  : open
                    ? "bg-surface-subtle/60 font-medium text-foreground hover:bg-accent-subtle hover:text-accent"
                    : "text-muted-foreground/40 hover:bg-surface-subtle/40",
              )}
            >
              {Number(date.slice(8))}
              {open && !isSelected && (
                <span aria-hidden="true" className="absolute bottom-1.5 size-1 rounded-full bg-accent" />
              )}
            </button>
          );
        })}
      </div>

      <div aria-live="polite" className="min-h-0">
        {note && (
          <p className="flex items-start gap-2 rounded-xl bg-surface-subtle/70 px-3.5 py-3 text-sm leading-relaxed text-muted-foreground animate-fade">
            <Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
            <span>{note}</span>
          </p>
        )}
      </div>
    </div>
  );
}
