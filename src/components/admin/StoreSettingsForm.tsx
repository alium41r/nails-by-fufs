"use client";

import React, { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { saveStudioSettings, type StudioSettingsInput } from "@/app/admin/content/actions";
import { announce } from "@/components/admin/orders/toast";
import { AdminButton, Field, Select, TextArea, TextInput } from "@/components/admin/ui/controls";
import { cn } from "@/lib/utils";

export type StoreSettingsValues = StudioSettingsInput;

/** Pages the announcement bar can point at. */
export const ANNOUNCEMENT_PAGES: { href: string; label: string }[] = [
  { href: "", label: "No link" },
  { href: "/shop", label: "Shop" },
  { href: "/collections", label: "Collections" },
  { href: "/custom", label: "Custom sets" },
  { href: "/book-appointment", label: "Book an appointment" },
  { href: "/size-guide", label: "Size guide" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="grid gap-0.5">
        <h2 id={id} className="text-base font-semibold text-foreground">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/**
 * The studio's settings as one plain form. Saving sends everything at once so
 * there is a single "Save" to remember.
 */
export function StoreSettingsForm({ values }: { values: StoreSettingsValues }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [baseline, setBaseline] = useState(values);
  const [form, setForm] = useState(values);
  const edited = JSON.stringify(form) !== JSON.stringify(baseline);

  const set = <K extends keyof StoreSettingsValues>(key: K, value: StoreSettingsValues[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  const text = (key: keyof StoreSettingsValues) => ({
    value: form[key] as string,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(key, event.target.value as never),
  });

  const pageKnown = ANNOUNCEMENT_PAGES.some((page) => page.href === form.announcementHref);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await saveStudioSettings(form);
      if (result.ok) {
        announce("Settings saved.");
        setBaseline(form);
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="grid max-w-3xl gap-5">
      <fieldset disabled={pending} className="grid min-w-0 gap-5">
        <Section title="Contact" description="How customers reach you. Shown on the contact page, in the footer and on WhatsApp buttons.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" htmlFor="s-phone">
              <TextInput id="s-phone" type="tel" inputMode="tel" autoComplete="off" className="h-11" {...text("phone")} />
            </Field>
            <Field label="WhatsApp number" htmlFor="s-whatsapp" optional hint="Leave empty if it's the same as your phone.">
              <TextInput id="s-whatsapp" type="tel" inputMode="tel" autoComplete="off" placeholder={form.phone || "0300 1234567"} className="h-11" {...text("whatsapp")} />
            </Field>
            <Field label="Email" htmlFor="s-email">
              <TextInput id="s-email" type="email" autoComplete="off" className="h-11" {...text("email")} />
            </Field>
            <Field label="Instagram name" htmlFor="s-instagram" optional>
              <div className="relative">
                <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">@</span>
                <TextInput id="s-instagram" autoComplete="off" autoCapitalize="none" placeholder="nailsbyfufs" className="h-11 pl-7" {...text("instagram")} />
              </div>
            </Field>
          </div>
          <Field label="Address or area" htmlFor="s-address" optional hint="Whatever you're happy for customers to see, e.g. DHA Phase 5, Lahore.">
            <TextArea id="s-address" rows={2} {...text("address")} />
          </Field>
        </Section>

        <Section title="Payments" description="How customers pay you. Added to your “order confirmed” WhatsApp message and shown on their tracking page.">
          <Field label="Payment instructions" htmlFor="s-payment" optional>
            <TextArea
              id="s-payment"
              rows={4}
              maxLength={1000}
              placeholder={"e.g. Please send the total to JazzCash 0300 1234567 (Fufs) and WhatsApp me the screenshot. Cash on delivery is also fine."}
              {...text("paymentInstructions")}
            />
          </Field>
        </Section>

        <Section title="Announcement bar" description="The thin strip at the very top of every page.">
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-xl border border-border px-4">
            <span className="text-sm font-medium">Show the announcement bar</span>
            <input
              type="checkbox"
              role="switch"
              checked={form.announcementOn}
              onChange={(event) => set("announcementOn", event.target.checked)}
              className="size-5 cursor-pointer accent-[var(--accent)]"
            />
          </label>
          <div className={cn("grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]", !form.announcementOn && "opacity-60")}>
            <Field label="Message" htmlFor="s-ann-text">
              <TextInput id="s-ann-text" maxLength={140} placeholder="Free delivery in Lahore this week" className="h-11" {...text("announcementText")} />
            </Field>
            <Field label="Tapping it opens" htmlFor="s-ann-link">
              <Select id="s-ann-link" value={form.announcementHref} onChange={(event) => set("announcementHref", event.target.value)} className="h-11">
                {!pageKnown && <option value={form.announcementHref}>{form.announcementHref}</option>}
                {ANNOUNCEMENT_PAGES.map((page) => (
                  <option key={page.href} value={page.href}>{page.label}</option>
                ))}
              </Select>
            </Field>
          </div>
        </Section>

        <Section title="Shop name & search listing" description="How your shop is named on the site and in Google results.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Shop name" htmlFor="s-name">
              <TextInput id="s-name" required className="h-11" {...text("name")} />
            </Field>
            <Field label="Tagline" htmlFor="s-tagline" optional hint="The small line beside your name.">
              <TextInput id="s-tagline" className="h-11" {...text("tagline")} />
            </Field>
          </div>
          <Field label="Title in Google" htmlFor="s-meta-title">
            <TextInput id="s-meta-title" maxLength={120} className="h-11" {...text("metaTitle")} />
          </Field>
          <Field label="Description in Google" htmlFor="s-meta-description" optional hint="One or two sentences about what you make.">
            <TextArea id="s-meta-description" rows={2} maxLength={300} {...text("metaDescription")} />
          </Field>

          <details className="group rounded-xl border border-border p-3">
            <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between text-sm font-medium">
              Social links in the footer
              <span aria-hidden="true" className="text-muted-foreground transition-transform group-open:rotate-180">⌄</span>
            </summary>
            <div className="grid gap-3 pt-3">
              {form.socials.map((social, index) => (
                <div key={social.key} className="grid gap-2 rounded-lg bg-surface-subtle/50 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end">
                  <Field label="Name" htmlFor={`social-name-${index}`}>
                    <TextInput
                      id={`social-name-${index}`}
                      value={social.label}
                      placeholder="TikTok"
                      onChange={(event) => set("socials", form.socials.map((entry) => entry.key === social.key ? { ...entry, label: event.target.value } : entry))}
                    />
                  </Field>
                  <Field label="Web address" htmlFor={`social-url-${index}`}>
                    <TextInput
                      id={`social-url-${index}`}
                      type="url"
                      value={social.href}
                      placeholder="https://"
                      onChange={(event) => set("socials", form.socials.map((entry) => entry.key === social.key ? { ...entry, href: event.target.value } : entry))}
                    />
                  </Field>
                  <div className="flex items-center gap-3">
                    <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={social.enabled}
                        onChange={(event) => set("socials", form.socials.map((entry) => entry.key === social.key ? { ...entry, enabled: event.target.checked } : entry))}
                      />
                      Show
                    </label>
                    <AdminButton type="button" variant="ghost" size="sm" onClick={() => set("socials", form.socials.filter((entry) => entry.key !== social.key))}>
                      Remove
                    </AdminButton>
                  </div>
                </div>
              ))}
              <AdminButton
                type="button"
                size="sm"
                className="w-fit"
                onClick={() => set("socials", [...form.socials, { key: crypto.randomUUID(), label: "", href: "", enabled: true }])}
              >
                Add a link
              </AdminButton>
            </div>
          </details>
        </Section>

        {error && (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger-subtle p-3.5 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-3 shadow-lg lg:bottom-4">
          <p aria-live="polite" className="min-w-28 flex-1 text-sm text-muted-foreground">
            {pending ? "Saving…" : edited ? "You have unsaved changes" : "Everything is saved"}
          </p>
          {edited && (
            <AdminButton type="button" variant="ghost" onClick={() => { setForm(baseline); setError(null); }}>
              Undo
            </AdminButton>
          )}
          <AdminButton type="submit" variant="accent" disabled={!edited || pending}>
            Save settings
          </AdminButton>
        </div>
      </fieldset>
    </form>
  );
}
