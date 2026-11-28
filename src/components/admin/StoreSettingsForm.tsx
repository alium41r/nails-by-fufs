"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { resetContentDocumentAction, saveStoreSettings } from "@/app/admin/content-actions";
import { AdminSection } from "@/components/admin/ui/primitives";
import {
  AdminButton,
  Field,
  TextArea,
  TextInput,
} from "@/components/admin/ui/controls";
import { cn } from "@/lib/utils";
import { DEFAULT_CONTACT, DEFAULT_IDENTITY, DEFAULT_SOCIALS, type SocialLink } from "@/lib/site-content-schema";

export interface StoreSettingsValues {
  name: string;
  shortName: string;
  tagline: string;
  footerTagline: string;
  mobileTagline: string;
  metaTitle: string;
  metaDescription: string;
  homeMetaTitle: string;
  homeMetaDescription: string;
  email: string;
  phone: string;
  addressLines: string;
  country: string;
  jurisdiction: string;
  socials: SocialLink[];
}

function ResetButton({
  contentKey,
  description,
  pending,
  onReset,
}: {
  contentKey: string;
  description: string;
  pending: boolean;
  onReset: (key: string, description: string) => void;
}) {
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => onReset(contentKey, description)}
      className="text-[13px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
      title="Restore the wording the site shipped with"
    >
      Restore original
    </button>
  );
}

export function StoreSettingsForm({ values }: { values: StoreSettingsValues }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; message: string } | null>(null);
  const [form, setForm] = useState(values);
  const edited = JSON.stringify(form) !== JSON.stringify(values);

  const set = <K extends keyof StoreSettingsValues>(key: K, value: StoreSettingsValues[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setNotice(null);
    startTransition(async () => {
      const result = await saveStoreSettings(form);
      if (result.ok) {
        setNotice({ kind: "ok", message: "Settings saved." });
        setForm({
          ...Object.fromEntries(Object.entries(form).filter(([key]) => key !== "socials").map(([key, value]) => [key, typeof value === "string" ? value.trim() : value])) as Omit<StoreSettingsValues, "socials">,
          socials: form.socials.filter(({ label, href }) => label.trim() && href.trim()).map((social) => ({ ...social, label: social.label.trim(), href: social.href.trim() })),
        });
        router.refresh();
      } else {
        setNotice({ kind: "error", message: result.error });
      }
    });
  };

  const reset = (key: string, description: string) => {
    if (!window.confirm(`Restore ${description} to the original settings?`)) return;
    setNotice(null);
    startTransition(async () => {
      const result = await resetContentDocumentAction({ key });
      if (result.ok) {
        setNotice({ kind: "ok", message: "Original settings restored." });
        setForm((current) => {
          if (key === "site.identity") return { ...current, ...DEFAULT_IDENTITY };
          if (key === "site.contact") return { ...current, ...DEFAULT_CONTACT, addressLines: DEFAULT_CONTACT.addressLines.join("\n") };
          return { ...current, socials: DEFAULT_SOCIALS };
        });
        router.refresh();
      } else {
        setNotice({ kind: "error", message: result.error });
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="max-w-4xl">
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-6">
      {notice && (
        <p
          role={notice.kind === "error" ? "alert" : "status"}
          className={cn(
            "rounded-lg border p-3.5 text-[13px]",
            notice.kind === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300",
          )}
        >
          {notice.message}
        </p>
      )}

      {/* ── Business identity ───────────────────────────────────────────── */}
      <AdminSection
        title="Studio name"
        description="Update how the studio name appears across the site."
        actions={<ResetButton contentKey="site.identity" description="the business name" pending={pending} onReset={reset} />}
        className="rounded-xl border border-border bg-surface p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Business name" htmlFor="s-name" hint="Shown in the header and footer.">
            <TextInput
              id="s-name"
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
            />
          </Field>
          <Field
            label="Short name"
            htmlFor="s-short"
            optional
            hint="A shorter version for compact layouts."
          >
            <TextInput
              id="s-short"
              value={form.shortName}
              onChange={(event) => set("shortName", event.target.value)}
            />
          </Field>
        </div>

        <Field
          label="Tagline"
          htmlFor="s-tagline"
          optional
          hint="Shown below your studio name."
        >
          <TextInput
            id="s-tagline"
            value={form.tagline}
            onChange={(event) => set("tagline", event.target.value)}
          />
        </Field>
      </AdminSection>

      {/* ── Contact ─────────────────────────────────────────────────────── */}
      <AdminSection
        title="Contact details"
        description="Shown on the contact page and in your store policies."
        actions={<ResetButton contentKey="site.contact" description="the contact details" pending={pending} onReset={reset} />}
        className="rounded-xl border border-border bg-surface p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Email" htmlFor="s-email">
            <TextInput
              id="s-email"
              type="email"
              value={form.email}
              onChange={(event) => set("email", event.target.value)}
            />
          </Field>
          <Field label="Phone" htmlFor="s-phone">
            <TextInput
              id="s-phone"
              type="tel"
              value={form.phone}
              onChange={(event) => set("phone", event.target.value)}
            />
          </Field>
        </div>

        <Field
          label="Address"
          htmlFor="s-address"
          optional
          hint="Enter a city or area you want customers to see."
        >
          <TextArea
            id="s-address"
            value={form.addressLines}
            onChange={(event) => set("addressLines", event.target.value)}
            rows={2}
          />
        </Field>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Country" htmlFor="s-country">
            <TextInput
              id="s-country"
              value={form.country}
              onChange={(event) => set("country", event.target.value)}
            />
          </Field>
          <Field
            label="Governing law"
            htmlFor="s-jurisdiction"
            optional
            hint="Named in the Terms & Conditions."
          >
            <TextInput
              id="s-jurisdiction"
              value={form.jurisdiction}
              onChange={(event) => set("jurisdiction", event.target.value)}
            />
          </Field>
        </div>
      </AdminSection>

      {/* ── Socials ─────────────────────────────────────────────────────── */}
      <AdminSection
        title="Social links"
        description="Shown in the footer. You can hide or remove a link here."
        actions={<ResetButton contentKey="site.socials" description="the social links" pending={pending} onReset={reset} />}
        className="rounded-xl border border-border bg-surface p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3">
          {form.socials.map((social, index) => (
            <div key={social.key} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <Field label="Name" htmlFor={`social-name-${index}`}>
                <TextInput
                  id={`social-name-${index}`}
                  value={social.label}
                  onChange={(event) => set("socials", form.socials.map((entry) => entry.key === social.key ? { ...entry, label: event.target.value } : entry))}
                  placeholder="Instagram"
                />
              </Field>
              <Field label="Web address" htmlFor={`social-url-${index}`}>
                <TextInput
                  id={`social-url-${index}`}
                  value={social.href}
                  type="url"
                  onChange={(event) => set("socials", form.socials.map((entry) => entry.key === social.key ? { ...entry, href: event.target.value } : entry))}
                  placeholder="https://"
                />
              </Field>
              <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={social.enabled} onChange={(event) => set("socials", form.socials.map((entry) => entry.key === social.key ? { ...entry, enabled: event.target.checked } : entry))} />
                  Show in footer
                </label>
                <AdminButton type="button" variant="ghost" size="sm" onClick={() => set("socials", form.socials.filter((entry) => entry.key !== social.key))}>Remove</AdminButton>
              </div>
            </div>
          ))}
        </div>

        <div>
          <AdminButton
            type="button"
            size="sm"
            onClick={() => set("socials", [...form.socials, { key: crypto.randomUUID(), label: "", href: "", enabled: true }])}
          >
            Add social link
          </AdminButton>
        </div>
      </AdminSection>

      {/* ── Advanced: search, sharing and surface accents ────────────────── */}
      <details className="group rounded-xl border border-border bg-surface p-4 sm:p-5">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-[15px] font-medium text-foreground">
          Advanced settings
          <span
            aria-hidden="true"
            className="text-muted-foreground transition-transform group-open:rotate-180"
          >
            ⌄
          </span>
        </summary>

        <div className="flex flex-col gap-8 pt-6">
          <p className="max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
            Set the page titles and descriptions used in search results, link previews, and the site menu.
          </p>

          <div className="flex flex-col gap-5">
            <Field
              label="Site title"
              htmlFor="s-meta-title"
              hint="Used in browser tabs and link previews for every page."
            >
              <TextInput
                id="s-meta-title"
                value={form.metaTitle}
                onChange={(event) => set("metaTitle", event.target.value)}
              />
            </Field>
            <Field label="Site description" htmlFor="s-meta-description">
              <TextArea
                id="s-meta-description"
                value={form.metaDescription}
                onChange={(event) => set("metaDescription", event.target.value)}
                rows={2}
              />
            </Field>
          </div>

          <div className="flex flex-col gap-5 border-t border-border/50 pt-5">
            <Field label="Homepage title" htmlFor="s-home-title">
              <TextInput
                id="s-home-title"
                value={form.homeMetaTitle}
                onChange={(event) => set("homeMetaTitle", event.target.value)}
              />
            </Field>
            <Field label="Homepage description" htmlFor="s-home-description">
              <TextArea
                id="s-home-description"
                value={form.homeMetaDescription}
                onChange={(event) => set("homeMetaDescription", event.target.value)}
                rows={2}
              />
            </Field>
          </div>

          <div className="flex flex-col gap-5 border-t border-border/50 pt-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field
                label="Footer tagline"
                htmlFor="s-footer-tagline"
                hint="Shown under the footer wordmark."
              >
                <TextInput
                  id="s-footer-tagline"
                  value={form.footerTagline}
                  onChange={(event) => set("footerTagline", event.target.value)}
                />
              </Field>
              <Field
                label="Mobile menu tagline"
                htmlFor="s-mobile-tagline"
                hint="Shown at the end of the mobile menu."
              >
                <TextInput
                  id="s-mobile-tagline"
                  value={form.mobileTagline}
                  onChange={(event) => set("mobileTagline", event.target.value)}
                />
              </Field>
            </div>
          </div>
        </div>
      </details>

      <div className="sticky bottom-3 z-30 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-3 shadow-sm sm:bottom-4">
        <p aria-live="polite" className="min-w-28 flex-1 text-sm text-muted-foreground">
          {pending ? "Saving…" : edited ? "Unsaved changes" : "All changes saved"}
        </p>
        {edited && <AdminButton type="button" variant="ghost" onClick={() => setForm(values)}>Undo changes</AdminButton>}
        <AdminButton type="submit" variant="primary" disabled={!edited}>Save settings</AdminButton>
      </div>
      </fieldset>
    </form>
  );
}
