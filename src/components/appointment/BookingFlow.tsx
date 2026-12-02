"use client";

import React, { useRef, useState } from "react";
import { AlertCircle, CalendarDays, Check, Clock, MapPin } from "lucide-react";

import { submitAppointmentRequest } from "@/app/book-appointment/actions";
import { NextSteps } from "@/components/submission/NextSteps";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import {
  APPOINTMENT_SERVICES,
  INITIAL_APPOINTMENT_STATE,
  serviceName,
  type AppointmentFormState,
  type AppointmentServiceId,
} from "@/data/appointment";
import { FIELD_LIMITS } from "@/lib/appointment-validation";
import { formatDate, formatDuration, formatTime, type DayAvailability } from "@/lib/booking";
import { cn } from "@/lib/utils";
import { BookingCalendar } from "./BookingCalendar";
import { PageText } from "@/components/studio/InlineEdit";
import { StudioContent } from "@/components/studio/StudioContent";

type Errors = Partial<Record<keyof AppointmentFormState | "form", string>>;

interface Success {
  token: string;
  reference: string;
  date: string;
  time: string;
  service: string;
  name: string;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function scrollToStep(element: HTMLElement | null) {
  if (!element) return;
  requestAnimationFrame(() => {
    element.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  });
}

function firstOpenDay(days: DayAvailability[], preferred?: string): string {
  if (preferred && days.some((day) => day.date === preferred && day.slots.length > 0)) return preferred;
  return days.find((day) => day.slots.length > 0)?.date ?? "";
}

/**
 * The whole booking journey on one page, in three plain steps:
 * what you'd like → a day and a time → your details.
 *
 * Each step appears once the one before it is answered, so the customer only
 * ever sees one decision at a time. Times come from the studio's real opening
 * hours; the server re-checks the chosen one before anything is saved.
 */
export function BookingFlow({
  initialDays,
  slotMinutes,
  location,
  note,
  minNoticeHours,
  maxDaysAhead,
  whatsapp,
}: {
  initialDays: DayAvailability[];
  slotMinutes: number;
  location: string;
  note: string;
  minNoticeHours: number;
  maxDaysAhead: number;
  whatsapp: string;
}) {
  const [days, setDays] = useState(initialDays);
  const [form, setForm] = useState<AppointmentFormState>(() => ({
    ...INITIAL_APPOINTMENT_STATE,
    preferredDate: firstOpenDay(initialDays),
  }));
  const [errors, setErrors] = useState<Errors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState<Success | null>(null);

  const stepTwo = useRef<HTMLElement>(null);
  const stepThree = useRef<HTMLElement>(null);
  // Idempotency key for this booking: reused across retries so a double click
  // or a lost response cannot create a second request.
  const requestToken = useRef<string | null>(null);

  const selectedDay = days.find((day) => day.date === form.preferredDate);
  const slots = selectedDay?.slots ?? [];

  const update = (patch: Partial<AppointmentFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(patch) as (keyof AppointmentFormState)[]) delete next[key];
      delete next.form;
      return next;
    });
  };

  const chooseService = (id: AppointmentServiceId) => {
    const firstTime = !form.serviceType;
    update({ serviceType: id });
    if (firstTime) scrollToStep(stepTwo.current);
  };

  const chooseDate = (date: string) => {
    const day = days.find((entry) => entry.date === date);
    update({
      preferredDate: date,
      preferredTime: day?.slots.includes(form.preferredTime) ? form.preferredTime : "",
    });
  };

  const chooseTime = (time: string) => {
    const firstTime = !form.preferredTime;
    update({ preferredTime: time });
    if (firstTime) scrollToStep(stepThree.current);
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (!form.serviceType) next.serviceType = "Please choose what you'd like done";
    if (!form.preferredDate || !form.preferredTime) next.preferredTime = "Please pick a day and a time";
    if (!form.name.trim()) next.name = "Please enter your name";
    const digits = form.phone.replace(/\D/g, "");
    if (!form.phone.trim()) next.phone = "Please enter your WhatsApp or phone number";
    else if (digits.length < 10 || digits.length > 15) next.phone = "Please check this number";
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      next.email = "Please check this email address";
    }
    return next;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    const found = validate();
    if (Object.keys(found).length > 0) {
      setErrors({ ...found, form: "Please check the highlighted details." });
      if (found.preferredTime && !found.serviceType) scrollToStep(stepTwo.current);
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    try {
      requestToken.current ??= crypto.randomUUID();
      const result = await submitAppointmentRequest({
        ...form,
        alternateDate: "",
        requestToken: requestToken.current,
      });
      if (!result.ok) {
        if (result.availability) {
          setDays(result.availability);
          setForm((prev) => ({
            ...prev,
            preferredDate: firstOpenDay(result.availability ?? [], prev.preferredDate),
            preferredTime: "",
          }));
          setErrors({ preferredTime: result.errors.preferredTime });
          scrollToStep(stepTwo.current);
          return;
        }
        const { form: formError, ...fieldErrors } = result.errors;
        setErrors({
          ...fieldErrors,
          form: formError ?? Object.values(fieldErrors)[0] ?? "Please check the highlighted details.",
        });
        return;
      }
      setSuccess({
        token: result.token,
        reference: result.reference,
        date: form.preferredDate,
        time: form.preferredTime,
        service: serviceName(form.serviceType),
        name: form.name.trim(),
      });
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    } catch {
      setErrors({ form: "Something went wrong sending your request. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    const when = `${formatDate(success.date)} at ${formatTime(success.time)}`;
    return (
      <NextSteps
        kind="booking"
        token={success.token}
        reference={success.reference}
        summary={`${formatDate(success.date, { short: true })}, ${formatTime(success.time)}`}
        title={`Thank you, ${success.name.split(/\s+/)[0]}`}
        message={
          <>
            Your request for <strong className="font-medium text-foreground">{when}</strong> is with Fufs.
            It isn&apos;t confirmed yet — she&apos;ll check her diary and message you to confirm.
          </>
        }
        whatsapp={whatsapp}
        whatsappMessage={`Hi Fufs! I requested an appointment on ${when} (ref ${success.reference}).`}
        secondaryHref="/shop"
        secondaryLabel="Browse sets while you wait"
      >
        <dl className="grid w-full grid-cols-1 gap-3 rounded-xl border border-border p-4 text-sm sm:grid-cols-2">
          <SummaryItem label="Day" value={formatDate(success.date, { withYear: true })} />
          <SummaryItem label="Time" value={`${formatTime(success.time)} · about ${formatDuration(slotMinutes)}`} />
          <SummaryItem label="Where" value={location} />
          <SummaryItem label="Appointment" value={success.service} />
        </dl>
      </NextSteps>
    );
  }

  const hasOpenDays = days.some((day) => day.slots.length > 0);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 sm:gap-14">
      <header className="flex flex-col items-center gap-4 text-center">
        <span className="eyebrow text-accent"><PageText id="book.hero.eyebrow" label="Eyebrow">In-studio appointments</PageText></span>
        <h1 className="font-display text-4xl font-light tracking-tight text-balance text-foreground sm:text-5xl"><PageText id="book.hero.title" label="Title">
          Book an appointment
        </PageText></h1>
        <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base"><PageText id="book.hero.text" label="Intro">
          Builder gel or Gel-X extensions with Fufs at her Lahore studio. Pick a time that suits you
          and she&apos;ll confirm it with you on WhatsApp.
        </PageText></p>
        <ul className="flex flex-wrap items-center justify-center gap-2 pt-1 text-sm text-foreground">
          <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5">
            <MapPin className="size-3.5 text-accent" aria-hidden="true" />
            <StudioContent target={{ key: "studio.booking", field: "location", label: "Studio address" }}>
              {location}
            </StudioContent>
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5">
            <Clock className="size-3.5 text-accent" aria-hidden="true" />
            About {formatDuration(slotMinutes)}
          </li>
        </ul>
      </header>

      <form onSubmit={handleSubmit} noValidate aria-busy={isSubmitting} className="flex flex-col gap-10 sm:gap-12">
        {/* Step 1 — service */}
        <Step number={1} title={<PageText id="book.step1.title" label="Step title">What would you like?</PageText>} done={Boolean(form.serviceType)}>
          <div role="radiogroup" aria-label="Appointment type" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {APPOINTMENT_SERVICES.map((service) => {
              const selected = form.serviceType === service.id;
              return (
                <button
                  key={service.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => chooseService(service.id)}
                  className={cn(
                    "flex min-h-24 flex-col items-start gap-1.5 rounded-2xl border p-4 text-left transition-all sm:p-5",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    selected
                      ? "border-accent bg-accent-subtle shadow-soft"
                      : "border-border bg-surface hover:border-accent/60",
                  )}
                >
                  <span className="flex w-full items-start justify-between gap-2">
                    <span className={cn("text-base font-medium", selected ? "text-accent" : "text-foreground")}>
                      <PageText id={`book.service.${service.id}.name`} label="Option title">{service.name}</PageText>
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                        selected ? "border-accent bg-accent text-accent-foreground" : "border-border",
                      )}
                    >
                      {selected && <Check className="size-3" />}
                    </span>
                  </span>
                  <span className="text-sm leading-relaxed text-muted-foreground"><PageText id={`book.service.${service.id}.text`} label="Option text">{service.description}</PageText></span>
                </button>
              );
            })}
          </div>
          {errors.serviceType && <FieldError>{errors.serviceType}</FieldError>}
        </Step>

        {/* Step 2 — day and time */}
        {form.serviceType && (
          <Step ref={stepTwo} number={2} title={<PageText id="book.step2.title" label="Step title">Pick a day and time</PageText>} done={Boolean(form.preferredTime)}>
            {note && <p className="text-sm leading-relaxed text-muted-foreground">{note}</p>}
            {hasOpenDays ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-8">
                <div className="card p-3 sm:p-5">
                  <BookingCalendar
                    days={days}
                    selected={form.preferredDate}
                    onSelect={chooseDate}
                    minNoticeHours={minNoticeHours}
                    maxDaysAhead={maxDaysAhead}
                  />
                </div>
                <div className="flex flex-col gap-3">
                  <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <CalendarDays className="size-4 text-accent" aria-hidden="true" />
                    {form.preferredDate ? formatDate(form.preferredDate) : "Choose a day"}
                  </p>
                  {slots.length > 0 ? (
                    <div role="radiogroup" aria-label="Start time" className="grid grid-cols-3 gap-2">
                      {slots.map((time) => {
                        const selected = form.preferredTime === time;
                        return (
                          <button
                            key={time}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => chooseTime(time)}
                            className={cn(
                              "min-h-11 rounded-full border px-2 text-sm font-medium tabular-nums transition-colors",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                              selected
                                ? "border-accent bg-accent text-accent-foreground"
                                : "border-border bg-surface text-foreground hover:border-accent/60 hover:text-accent",
                            )}
                          >
                            {formatTime(time)}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Pick a day with a dot to see its times.</p>
                  )}
                  <div aria-live="polite">
                    {errors.preferredTime && <FieldError>{errors.preferredTime}</FieldError>}
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Times are Lahore time. Each appointment takes about {formatDuration(slotMinutes)}.
                  </p>
                </div>
              </div>
            ) : (
              <p className="rounded-2xl bg-surface-subtle/60 p-5 text-sm leading-relaxed text-muted-foreground"><PageText id="book.full.text" label="Message">
                Every time is taken at the moment. Please message the studio on WhatsApp and Fufs will
                find you a slot.
              </PageText></p>
            )}
          </Step>
        )}

        {/* Step 3 — details */}
        {form.serviceType && form.preferredTime && (
          <Step ref={stepThree} number={3} title={<PageText id="book.step3.title" label="Step title">Your details</PageText>}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
              <Input
                id="appt-name"
                label="Your name"
                autoComplete="name"
                required
                maxLength={FIELD_LIMITS.name}
                value={form.name}
                error={errors.name}
                onChange={(event) => update({ name: event.target.value })}
              />
              <Input
                id="appt-phone"
                type="tel"
                inputMode="tel"
                label="WhatsApp number"
                autoComplete="tel"
                placeholder="0300 1234567"
                required
                maxLength={FIELD_LIMITS.phone}
                value={form.phone}
                error={errors.phone}
                helperText="Fufs confirms on WhatsApp."
                onChange={(event) => update({ phone: event.target.value })}
              />
            </div>
            <Input
              id="appt-email"
              type="email"
              label="Email (optional)"
              autoComplete="email"
              maxLength={FIELD_LIMITS.email}
              value={form.email}
              error={errors.email}
              onChange={(event) => update({ email: event.target.value })}
            />
            <Input
              id="appt-set"
              label="Any design in mind? (optional)"
              placeholder="Colour, length, shape, or a set from the shop"
              maxLength={FIELD_LIMITS.setDetails}
              value={form.setDetails}
              error={errors.setDetails}
              onChange={(event) => update({ setDetails: event.target.value })}
            />
            <Textarea
              id="appt-notes"
              label="Anything else? (optional)"
              rows={3}
              maxLength={FIELD_LIMITS.notes}
              placeholder="Nail concerns, accessibility needs, or anything Fufs should know."
              value={form.notes}
              error={errors.notes}
              onChange={(event) => update({ notes: event.target.value })}
            />

            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface-subtle/50 p-4 sm:p-5">
              <p className="text-sm leading-relaxed text-foreground">
                <span className="font-medium">{serviceName(form.serviceType)}</span>
                <span className="text-muted-foreground">
                  {" "}· {formatDate(form.preferredDate)} at {formatTime(form.preferredTime)}
                </span>
              </p>
              <div aria-live="assertive">
                {errors.form && (
                  <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-subtle px-3.5 py-3 text-sm text-danger">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span>{errors.form}</span>
                  </p>
                )}
              </div>
              <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
                {isSubmitting ? "Sending…" : "Request this time"}
              </Button>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Nothing is charged here. Your time is held once Fufs confirms it.
              </p>
            </div>
          </Step>
        )}

        {!form.preferredTime && errors.form && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger-subtle px-3.5 py-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{errors.form}</span>
          </p>
        )}
      </form>
    </div>
  );
}

const Step = React.forwardRef<
  HTMLElement,
  { number: number; title: React.ReactNode; done?: boolean; children: React.ReactNode }
>(function Step({ number, title, done = false, children }, ref) {
  const headingId = `booking-step-${number}`;
  return (
    <section ref={ref} aria-labelledby={headingId} className="flex scroll-mt-24 flex-col gap-5 animate-rise">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full border text-sm font-medium",
            done ? "border-accent bg-accent text-accent-foreground" : "border-accent/50 text-accent",
          )}
        >
          {done ? <Check className="size-4" /> : number}
        </span>
        <h2 id={headingId} className="font-display text-2xl font-light tracking-tight text-foreground sm:text-3xl">
          <span className="sr-only">Step {number}: </span>
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
});

function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm text-danger">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="break-words text-foreground">{value}</dd>
    </div>
  );
}
