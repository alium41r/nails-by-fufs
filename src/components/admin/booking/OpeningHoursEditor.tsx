"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";

import { saveContentDocument } from "@/app/admin/content-actions";
import { AdminButton, Field, Select, TextArea, TextInput } from "@/components/admin/ui/controls";
import {
  SLOT_MINUTE_OPTIONS,
  WEEKDAYS,
  addDays,
  availabilityForDay,
  formatDate,
  formatDuration,
  formatNotice,
  formatTime,
  fromMinutes,
  isDate,
  relativeDayLabel,
  slotsForDay,
  studioNow,
  toMinutes,
  type BookingSettings,
  type DayHours,
} from "@/lib/booking";
import { cn } from "@/lib/utils";

/** Monday first, the way the owner thinks about her week. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const NOTICE_OPTIONS = [
  { value: 0, label: "Same day — no notice needed" },
  { value: 3, label: "3 hours" },
  { value: 12, label: "12 hours" },
  { value: 24, label: "1 day" },
  { value: 48, label: "2 days" },
  { value: 72, label: "3 days" },
  { value: 168, label: "1 week" },
];

const AHEAD_OPTIONS = [
  { value: 7, label: "1 week" },
  { value: 14, label: "2 weeks" },
  { value: 30, label: "1 month" },
  { value: 45, label: "6 weeks" },
  { value: 60, label: "2 months" },
  { value: 90, label: "3 months" },
  { value: 180, label: "6 months" },
];

/** Every half hour from 6 am to 11:30 pm, plus any odd value already saved. */
function timeOptions(extra: string[]): string[] {
  const set = new Set<string>();
  for (let minutes = 6 * 60; minutes <= 23 * 60 + 30; minutes += 30) set.add(fromMinutes(minutes));
  for (const value of extra) set.add(value);
  return [...set].sort();
}

function withOption<T extends { value: number; label: string }>(options: T[], value: number, label: string) {
  return options.some((option) => option.value === value) ? options : [...options, { value, label } as T].sort((a, b) => a.value - b.value);
}

/**
 * Opening hours — the owner's week, in one simple form.
 *
 * Everything the booking page offers is worked out from this: which days are
 * open, the hours, how long each appointment is, how much notice she needs and
 * which dates she's away. The preview shows the next seven days exactly as a
 * customer would see them.
 */
export function OpeningHoursEditor({
  initial,
  taken,
  nowIso,
}: {
  initial: BookingSettings;
  /** Confirmed "YYYY-MM-DD HH:mm" keys, for the preview. */
  taken: string[];
  nowIso: string;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState<BookingSettings>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [newDayOff, setNewDayOff] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const now = useMemo(() => new Date(nowIso), [nowIso]);
  const today = studioNow(now).date;
  const takenSet = useMemo(() => new Set(taken), [taken]);
  const times = timeOptions(settings.week.flatMap((day) => [day.start, day.end]));

  const update = (patch: Partial<BookingSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    setFeedback(null);
  };
  const updateDay = (index: number, patch: Partial<DayHours>) => {
    update({ week: settings.week.map((day, i) => (i === index ? { ...day, ...patch } : day)) });
  };

  const dayProblems = settings.week.map((day, index) => {
    if (!day.open) return null;
    if (toMinutes(day.end) <= toMinutes(day.start)) return "The closing time must be after the opening time.";
    if (slotsForDay(settings, addDays("2024-01-07", index)).length === 0) {
      return `Too short for one ${formatDuration(settings.slotMinutes)} appointment.`;
    }
    return null;
  });
  const blocking = settings.week.some((day) => day.open && toMinutes(day.end) <= toMinutes(day.start));
  const futureClosed = settings.closedDates.filter((date) => date >= today);
  const dirty = JSON.stringify(settings) !== saved;

  const preview = Array.from({ length: 7 }, (_, offset) =>
    availabilityForDay(settings, addDays(today, offset), takenSet, now),
  );

  const addDayOff = () => {
    if (!isDate(newDayOff) || newDayOff < today) {
      setFeedback({ ok: false, text: "Choose a day from today onwards." });
      return;
    }
    if (!settings.closedDates.includes(newDayOff)) {
      update({ closedDates: [...settings.closedDates, newDayOff].sort() });
    }
    setNewDayOff("");
  };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (blocking) {
      setFeedback({ ok: false, text: "Please fix the highlighted hours first." });
      return;
    }
    // Days off that have passed do nothing, so they are tidied away on save.
    const value: BookingSettings = { ...settings, closedDates: futureClosed };
    startTransition(async () => {
      const result = await saveContentDocument({ key: "studio.booking", value });
      if (result.ok) {
        setSettings(value);
        setSaved(JSON.stringify(value));
        setFeedback({ ok: true, text: "Saved. The booking page now uses these hours." });
        router.refresh();
      } else {
        setFeedback({ ok: false, text: result.error });
      }
    });
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-8">
      {/* On / off */}
      <section className="flex items-start justify-between gap-4 rounded-lg border border-border/70 bg-surface p-4 sm:p-5">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="booking-enabled-label" className="text-base font-semibold text-foreground">
            Online booking
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {settings.enabled
              ? "On — customers can pick an open time on the website."
              : "Paused — the booking page asks customers to message you on WhatsApp instead."}
          </p>
        </div>
        <Switch
          checked={settings.enabled}
          onChange={(enabled) => update({ enabled })}
          labelledBy="booking-enabled-label"
        />
      </section>

      {/* Week */}
      <section className="flex flex-col gap-3" aria-labelledby="week-heading">
        <div className="flex flex-col gap-1">
          <h2 id="week-heading" className="text-lg font-semibold text-foreground">Your week</h2>
          <p className="text-sm text-muted-foreground">Which days you take appointments, and your hours.</p>
        </div>
        <ul className="flex flex-col divide-y divide-border/60 rounded-lg border border-border/70 bg-surface">
          {WEEK_ORDER.map((index) => {
            const day = settings.week[index];
            const name = WEEKDAYS[index];
            const problem = dayProblems[index];
            return (
              <li key={name} className="flex flex-col gap-2 p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                  <div className="flex w-36 items-center gap-3">
                    <Switch
                      checked={day.open}
                      onChange={(open) => updateDay(index, { open })}
                      label={`Open on ${name}`}
                    />
                    <span className={cn("text-sm font-medium", day.open ? "text-foreground" : "text-muted-foreground")}>
                      {name}
                    </span>
                  </div>
                  {day.open ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        aria-label={`${name} opening time`}
                        value={day.start}
                        onChange={(event) => updateDay(index, { start: event.target.value })}
                        className="w-28"
                      >
                        {times.map((time) => (
                          <option key={time} value={time}>{formatTime(time)}</option>
                        ))}
                      </Select>
                      <span className="text-sm text-muted-foreground">to</span>
                      <Select
                        aria-label={`${name} closing time`}
                        value={day.end}
                        onChange={(event) => updateDay(index, { end: event.target.value })}
                        className="w-28"
                        aria-invalid={Boolean(problem)}
                      >
                        {times.map((time) => (
                          <option key={time} value={time}>{formatTime(time)}</option>
                        ))}
                      </Select>
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">Closed</span>
                  )}
                </div>
                {problem && <p className="text-[13px] text-rose-700 dark:text-rose-400">{problem}</p>}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Rules */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-3" aria-label="Booking rules">
        <Field label="Each appointment takes" htmlFor="slot-minutes">
          <Select
            id="slot-minutes"
            value={settings.slotMinutes}
            onChange={(event) => update({ slotMinutes: Number(event.target.value) })}
          >
            {withOption(
              SLOT_MINUTE_OPTIONS.map((value) => ({ value: value as number, label: formatDuration(value) })),
              settings.slotMinutes,
              formatDuration(settings.slotMinutes),
            ).map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Notice you need" htmlFor="min-notice">
          <Select
            id="min-notice"
            value={settings.minNoticeHours}
            onChange={(event) => update({ minNoticeHours: Number(event.target.value) })}
          >
            {withOption(NOTICE_OPTIONS, settings.minNoticeHours, formatNotice(settings.minNoticeHours)).map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </Select>
        </Field>
        <Field label="Customers can book up to" htmlFor="max-ahead">
          <Select
            id="max-ahead"
            value={settings.maxDaysAhead}
            onChange={(event) => update({ maxDaysAhead: Number(event.target.value) })}
          >
            {withOption(AHEAD_OPTIONS, settings.maxDaysAhead, `${settings.maxDaysAhead} days`).map((option) => (
              <option key={option.value} value={option.value}>{option.label} ahead</option>
            ))}
          </Select>
        </Field>
      </section>

      {/* Days off */}
      <section className="flex flex-col gap-3" aria-labelledby="days-off-heading">
        <div className="flex flex-col gap-1">
          <h2 id="days-off-heading" className="text-lg font-semibold text-foreground">Days off</h2>
          <p className="text-sm text-muted-foreground">Holidays or busy days — no one can book these.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Add a day off" htmlFor="day-off" className="min-w-0 flex-1 sm:max-w-60">
            <TextInput
              id="day-off"
              type="date"
              min={today}
              value={newDayOff}
              onChange={(event) => setNewDayOff(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addDayOff();
                }
              }}
            />
          </Field>
          <AdminButton type="button" onClick={addDayOff} disabled={!newDayOff}>
            <Plus className="size-4" aria-hidden="true" />
            Add day off
          </AdminButton>
        </div>
        {futureClosed.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {futureClosed.map((date) => (
              <li key={date} className="inline-flex items-center gap-1 rounded-full border border-border bg-surface py-1 pl-3.5 pr-1 text-sm">
                {formatDate(date, { withYear: date.slice(0, 4) !== today.slice(0, 4) })}
                <button
                  type="button"
                  onClick={() => update({ closedDates: settings.closedDates.filter((value) => value !== date) })}
                  aria-label={`Remove ${formatDate(date)}`}
                  className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground/80">No days off coming up.</p>
        )}
      </section>

      {/* Location + note */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2" aria-label="What customers see">
        <Field label="Studio location" htmlFor="booking-location" hint="Shown on the booking page and in confirmations. Keep it to the area — send the exact address on WhatsApp.">
          <TextInput
            id="booking-location"
            value={settings.location}
            maxLength={200}
            onChange={(event) => update({ location: event.target.value })}
          />
        </Field>
        <Field label="Note for customers" htmlFor="booking-note" optional hint="A short line above the calendar, e.g. “Closed for Eid 10–12 April”.">
          <TextArea
            id="booking-note"
            value={settings.note}
            maxLength={300}
            rows={2}
            onChange={(event) => update({ note: event.target.value })}
          />
        </Field>
      </section>

      {/* Preview */}
      <section className="flex flex-col gap-3" aria-labelledby="preview-heading">
        <div className="flex flex-col gap-1">
          <h2 id="preview-heading" className="text-lg font-semibold text-foreground">What customers will see</h2>
          <p className="text-sm text-muted-foreground">
            The next 7 days with these settings. Times already confirmed are left out.
          </p>
        </div>
        <ul className="flex flex-col divide-y divide-border/60 rounded-lg border border-border/70 bg-surface">
          {preview.map((day) => (
            <li key={day.date} className="flex flex-col gap-1.5 p-3.5 sm:flex-row sm:items-baseline sm:gap-4">
              <span className="text-sm font-medium text-foreground sm:w-44 sm:shrink-0">
                {relativeDayLabel(day.date, today) === formatDate(day.date)
                  ? formatDate(day.date)
                  : `${relativeDayLabel(day.date, today)} · ${formatDate(day.date, { short: true })}`}
              </span>
              {!settings.enabled ? (
                <span className="text-sm text-muted-foreground">Booking paused</span>
              ) : day.slots.length > 0 ? (
                <span className="flex flex-wrap gap-1.5">
                  {day.slots.map((slot) => (
                    <span key={slot} className="rounded-full bg-accent-subtle px-2.5 py-0.5 text-[13px] tabular-nums text-accent">
                      {formatTime(slot)}
                    </span>
                  ))}
                </span>
              ) : (
                <span className="text-sm text-muted-foreground">{PREVIEW_REASON[day.reason ?? "closed"]}</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Save */}
      <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-3 border-t border-border/70 bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-lg sm:border sm:px-4">
        <AdminButton type="submit" variant="primary" disabled={pending || !dirty} aria-busy={pending}>
          {pending ? "Saving…" : "Save opening hours"}
        </AdminButton>
        {dirty && !pending && (
          <AdminButton
            type="button"
            variant="ghost"
            onClick={() => {
              setSettings(JSON.parse(saved) as BookingSettings);
              setFeedback(null);
            }}
          >
            Undo changes
          </AdminButton>
        )}
        <span aria-live="polite" className="text-[13px]">
          {feedback ? (
            <span className={feedback.ok ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}>
              {feedback.text}
            </span>
          ) : dirty ? (
            <span className="text-muted-foreground">You have unsaved changes.</span>
          ) : null}
        </span>
      </div>
    </form>
  );
}

const PREVIEW_REASON: Record<string, string> = {
  closed: "Closed",
  past: "—",
  full: "Fully booked",
  "too-soon": "Too soon to book",
  "too-far": "Not open for booking yet",
};

function Switch({
  checked,
  onChange,
  label,
  labelledBy,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: string;
  labelledBy?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-labelledby={labelledBy}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        checked ? "bg-accent" : "bg-border",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block size-5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-6" : "translate-x-1",
        )}
      />
    </button>
  );
}
