import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CalendarHeart, FileText, Mail } from "lucide-react";

import { saveCustomOrderNoteAction, setCustomOrderStatusAction } from "@/app/admin/order-actions";
import { MessageMenu, WhatsAppButton } from "@/components/admin/orders/MessageMenu";
import { NoteForm } from "@/components/admin/orders/NoteForm";
import { QuickAction } from "@/components/admin/orders/QuickAction";
import { customTrackingUrl, siteOrigin } from "@/components/admin/orders/site-origin";
import { customStatusLabel, customStatusTone } from "@/components/admin/orders/status";
import { adminButtonClass } from "@/components/admin/ui/controls";
import { AdminPageHeader, StatusPill } from "@/components/admin/ui/primitives";
import { InstagramIcon } from "@/components/ui/BrandIcons";
import { AVAILABLE_LENGTHS, AVAILABLE_SHAPES, AVAILABLE_SIZING_OPTIONS } from "@/data/custom-order";
import { requireAdmin } from "@/lib/admin/auth";
import { daysUntil, humanDateTime } from "@/lib/admin/human-time";
import {
  CUSTOM_ORDER_ACTIONS,
  extractWhatsAppFromNotes,
  isCustomOrderStatus,
  parseNeededBy,
} from "@/lib/admin/lifecycle";
import { CUSTOM_TEMPLATES, customMessage, customTemplateForStatus, emailLink, instagramDmLink } from "@/lib/admin/message-templates";
import { isUuid } from "@/lib/admin/paths";
import { studioNow } from "@/lib/booking";
import { getPrisma } from "@/lib/prisma/db";
import { getSiteContent } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Custom request | Studio",
  robots: { index: false, follow: false },
};

const shapeName = (id: string) => AVAILABLE_SHAPES.find((shape) => shape.id === id)?.name ?? id;
const lengthName = (id: string) => AVAILABLE_LENGTHS.find((length) => length.id === id)?.name ?? id;
const sizingName = (id: string) => AVAILABLE_SIZING_OPTIONS.find((option) => option.id === id)?.name ?? id;
const isImage = (type: string) => /^image\/(png|jpe?g|webp|gif|heic|avif)$/i.test(type);

function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      {title && <h2 className="text-base font-semibold text-foreground">{title}</h2>}
      {children}
    </section>
  );
}

/** One custom set request. The customer's own words are shown as sent; only the decision and the note change. */
export default async function AdminCustomOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/custom-orders/${id}`);
  if (!isUuid(id)) notFound();

  const prisma = getPrisma();
  const [request, attachments, content, origin] = await Promise.all([
    prisma.custom_order_requests.findUnique({ where: { id } }),
    prisma.custom_order_attachments.findMany({
      where: { request_id: id },
      orderBy: [{ sort_order: "asc" }, { created_at: "asc" }],
      select: { id: true, original_filename: true, content_type: true, size_bytes: true },
    }),
    getSiteContent(),
    siteOrigin(),
  ]);
  if (!request) notFound();

  const now = new Date();
  const today = studioNow(now).date;
  const status = isCustomOrderStatus(request.status) ? request.status : null;
  const actions = status ? CUSTOM_ORDER_ACTIONS[status] : [];
  const phone = extractWhatsAppFromNotes(request.additional_notes);
  const notes = request.additional_notes?.replace(/\n*WhatsApp:\s*[^\n]+$/i, "").trim() || null;
  const due = parseNeededBy(request.event_date);
  const dueIn = due ? daysUntil(due, today) : null;

  const context = {
    customerName: request.name,
    neededBy: request.event_date,
    signature: content.identity.shortName || "Fufs",
    trackingUrl: customTrackingUrl(origin, request.submission_token),
  };
  const templates = CUSTOM_TEMPLATES.map((template) => ({ ...template, text: customMessage(template.id, context) }));
  const suggested = templates.find((template) => template.id === customTemplateForStatus(request.status)) ?? templates[0];
  const mail = emailLink(request.email, "Your custom set request", suggested.text);
  const instagram = instagramDmLink(request.instagram);

  const brief = [
    { label: "Shape", value: shapeName(request.shape) },
    { label: "Length", value: lengthName(request.length) },
    { label: "Sizing", value: [sizingName(request.sizing_preference), request.standard_size].filter(Boolean).join(" · ") },
    { label: "Their measurements", value: request.custom_measurements },
    { label: "Colours", value: request.color_palette },
    { label: "Budget", value: request.budget_guidance },
  ].filter((row) => row.value);

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-5">
      <AdminPageHeader
        back={{ href: "/admin/custom-orders", label: "← All custom requests" }}
        title={request.name}
        description={`Custom set request · ${humanDateTime(request.created_at, now)}`}
        actions={<StatusPill tone={customStatusTone(request.status)} className="px-3 py-1.5 text-sm">{customStatusLabel(request.status)}</StatusPill>}
      />

      {request.event_date && (
        <div className={`flex items-center gap-3 rounded-2xl border p-4 ${dueIn !== null && dueIn <= 14 ? "border-warning/40 bg-warning-subtle" : "border-border bg-surface"}`}>
          <CalendarHeart className={`size-6 shrink-0 ${dueIn !== null && dueIn <= 14 ? "text-warning" : "text-accent"}`} aria-hidden="true" />
          <div className="grid">
            <span className="text-xs font-medium text-muted-foreground">Needed by</span>
            <span className="text-lg font-semibold">{request.event_date}</span>
            {dueIn !== null && (
              <span className="text-sm text-muted-foreground">
                {dueIn < 0 ? "This date has passed" : dueIn === 0 ? "That's today" : dueIn === 1 ? "That's tomorrow" : `In ${dueIn} days`}
              </span>
            )}
          </div>
        </div>
      )}

      <Card>
        {actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {actions.map((action) => (
              <QuickAction
                key={action.to}
                action={setCustomOrderStatusAction}
                fields={{ id: request.id, expected_status: request.status, status: action.to }}
                label={action.label}
                variant={action.tone === "primary" ? "accent" : action.tone === "danger" ? "danger" : "secondary"}
                size="lg"
                className="flex-1 sm:flex-none"
                confirm={action.to === "declined" ? `Decline ${request.name}'s request?` : undefined}
              />
            ))}
          </div>
        )}
        <div className="grid gap-2 border-t border-border pt-4">
          <p className="text-sm font-medium">Reply to {request.name.split(/\s+/)[0]}</p>
          <div className="flex flex-wrap gap-2">
            {phone && <WhatsAppButton text={suggested.text} phone={phone} label="WhatsApp" />}
            {instagram && (
              <a href={instagram} target="_blank" rel="noreferrer" className={adminButtonClass("secondary")}>
                <InstagramIcon className="size-4" /> Instagram
              </a>
            )}
            {mail && (
              <a href={mail} className={adminButtonClass("secondary")}>
                <Mail className="size-4" aria-hidden="true" /> Email
              </a>
            )}
            <MessageMenu
              templates={templates}
              channels={{ phone, email: request.email, emailSubject: "Your custom set request", instagram: request.instagram }}
              label="Ready-written replies"
            />
          </div>
          <p className="text-sm text-muted-foreground">
            {[request.email, request.instagram ? `@${request.instagram.replace(/^@/, "")}` : null, phone ? `WhatsApp ${phone}` : null].filter(Boolean).join(" · ")}
          </p>
        </div>
      </Card>

      <Card title="Their idea">
        <p className="whitespace-pre-line text-[15px] leading-relaxed">{request.concept_description}</p>
        {notes && <p className="whitespace-pre-line rounded-xl bg-surface-subtle/60 p-3 text-sm leading-relaxed">{notes}</p>}
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-border pt-3 text-sm">
          {brief.map((row) => (
            <div key={row.label} className="grid min-w-0 gap-0.5">
              <dt className="text-xs text-muted-foreground">{row.label}</dt>
              <dd className="break-words font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card title={attachments.length ? `Inspiration photos (${attachments.length})` : "Inspiration photos"}>
        {attachments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No photos were sent.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {attachments.map((attachment) => (
              <li key={attachment.id}>
                <a
                  href={`/admin/attachments/${attachment.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="group block overflow-hidden rounded-xl border border-border bg-surface-subtle focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {isImage(attachment.content_type) ? (
                    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed Storage URL via the admin-only redirect
                    <img
                      src={`/admin/attachments/${attachment.id}`}
                      alt={`Inspiration photo: ${attachment.original_filename}`}
                      loading="lazy"
                      className="aspect-square w-full object-cover transition-transform group-hover:scale-[1.02]"
                    />
                  ) : (
                    <span className="flex aspect-square flex-col items-center justify-center gap-2 p-3 text-center text-xs text-muted-foreground">
                      <FileText className="size-6" aria-hidden="true" />
                      <span className="line-clamp-2 break-all">{attachment.original_filename}</span>
                    </span>
                  )}
                  <span className="sr-only">Open full size</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <NoteForm action={saveCustomOrderNoteAction} id={request.id} defaultValue={request.admin_note ?? ""} />
      </Card>
    </div>
  );
}
