import Link from "next/link";
import type { Metadata } from "next";
import { ChevronDown, Download, Plus } from "lucide-react";

import {
  addOtherSaleAction,
  deleteOtherSaleAction,
  deleteSharePaymentAction,
  recordSharePaymentAction,
  setSharePercentAction,
  setSoldPriceAction,
} from "@/app/admin/sales-actions";
import { FilterChips } from "@/components/admin/orders/FilterChips";
import { QuickAction } from "@/components/admin/orders/QuickAction";
import { RupeeInput, SoldPriceEditor, StudioForm } from "@/components/admin/sales/SalesForms";
import { Field, TextInput, adminButtonClass } from "@/components/admin/ui/controls";
import { AdminEmptyState, AdminPageHeader, AdminSection, StatusPill, type StatusTone } from "@/components/admin/ui/primitives";
import { requireAdmin } from "@/lib/admin/auth";
import {
  SALES_PERIODS,
  SALE_KIND_LABELS,
  formatPercent,
  groupByMonth,
  inPeriod,
  isSalesPeriod,
  monthLabel,
  periodRange,
  rupeesInput,
  shareOf,
  shortDate,
  totalsFor,
  type Sale,
  type SaleKind,
} from "@/lib/admin/sales";
import { loadSalesLedger } from "@/lib/admin/sales-data";
import { formatPrice } from "@/lib/currency";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sales | Studio",
  robots: { index: false, follow: false },
};

const path = "/admin/sales";

const KIND_TONE: Record<SaleKind, StatusTone> = {
  shop: "neutral",
  custom: "accent",
  booking: "positive",
  other: "attention",
};

export default async function AdminSalesPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  await requireAdmin(path);
  const { period: periodParam } = await searchParams;
  const period = isSalesPeriod(periodParam) ? periodParam : "all";

  const { sales, payments, basisPoints, today } = await loadSalesLedger();
  const percent = formatPercent(basisPoints);

  // The balance is always all-time: every sale ever, minus every payment.
  const allTime = totalsFor(sales, basisPoints);
  const paidMinor = payments.reduce((sum, payment) => sum + payment.amountMinor, 0);
  const owedMinor = allTime.shareMinor - paidMinor;

  const needsPrice = sales.filter((sale) => sale.priceMinor === null).sort((a, b) => b.date.localeCompare(a.date));
  const range = periodRange(period, today);
  const shown = sales.filter((sale) => sale.priceMinor !== null && inPeriod(sale.date, range));
  const shownTotals = totalsFor(shown, basisPoints);
  const months = groupByMonth(shown);
  const periodLabel = SALES_PERIODS.find((item) => item.key === period)?.label ?? "All time";

  return (
    <div className="grid gap-8">
      <AdminPageHeader
        title="Sales"
        description={`Every set sold and what it sold for, with the website's ${percent} share worked out for you.`}
        actions={
          <a href={`${path}/export?period=${period}`} className={adminButtonClass("secondary")} download>
            <Download className="size-4" aria-hidden="true" />
            Download
          </a>
        }
      />

      {/* ------------------------------------------------ what is owed */}
      <section aria-labelledby="share-owed" className="grid gap-5 rounded-3xl border border-accent/30 bg-accent-subtle/50 p-5 sm:p-7">
        <div className="grid gap-1">
          <h2 id="share-owed" className="text-sm font-medium text-muted-foreground">
            {owedMinor >= 0 ? `Website share still to pay (${percent})` : "Share paid ahead"}
          </h2>
          <p className="text-4xl font-semibold tracking-tight tabular-nums text-foreground sm:text-5xl">
            {formatPrice(Math.abs(owedMinor))}
          </p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {percent} of {formatPrice(allTime.soldMinor)} sold in total is {formatPrice(allTime.shareMinor)}
            {" "}· {formatPrice(paidMinor)} paid so far.
            {needsPrice.length > 0 && ` ${needsPrice.length} ${needsPrice.length === 1 ? "sale needs" : "sales need"} a price before it counts.`}
          </p>
        </div>

        <details className="group rounded-2xl border border-border bg-surface open:shadow-soft">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            Record a share payment
            <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <StudioForm action={recordSharePaymentAction} submitLabel="Save payment" className="border-t border-border p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Amount paid" htmlFor="payment-amount">
                <RupeeInput id="payment-amount" label="Amount paid" defaultValue={owedMinor > 0 ? rupeesInput(owedMinor) : ""} required />
              </Field>
              <Field label="Paid on" htmlFor="payment-date">
                <TextInput id="payment-date" type="date" name="date" defaultValue={today} max={today} required className="h-11 sm:h-10" />
              </Field>
              <Field label="Note" htmlFor="payment-note" optional>
                <TextInput id="payment-note" name="note" placeholder="e.g. JazzCash, November" maxLength={500} className="h-11 sm:h-10" />
              </Field>
            </div>
          </StudioForm>
        </details>
      </section>

      {/* ------------------------------------------------ needs a price */}
      {needsPrice.length > 0 && (
        <AdminSection
          title="Add what these sold for"
          description="Custom sets and bookings have no website price, so type in what the customer paid. Use “No charge” if it was free."
        >
          <ul className="grid gap-2">
            {needsPrice.map((sale) => (
              <SaleRow key={sale.key} sale={sale} basisPoints={basisPoints} />
            ))}
          </ul>
        </AdminSection>
      )}

      {/* ------------------------------------------------ the ledger */}
      <AdminSection title="Sold" divided>
        <FilterChips
          label="Show sales from"
          items={SALES_PERIODS.map((item) => ({
            label: item.label,
            href: item.key === "all" ? path : `${path}?period=${item.key}`,
            active: item.key === period,
          }))}
        />

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label={`Sold · ${periodLabel.toLowerCase()}`} value={formatPrice(shownTotals.soldMinor)} />
          <Stat label={`Website share · ${percent}`} value={formatPrice(shownTotals.shareMinor)} accent />
          <Stat label="Sales" value={String(shownTotals.count)} className="col-span-2 sm:col-span-1" />
        </dl>

        {months.length === 0 ? (
          <AdminEmptyState
            title={period === "all" ? "No sales yet" : `No sales ${periodLabel.toLowerCase()}`}
            description="Shop orders appear here once you confirm them. Custom sets and bookings appear once accepted, with the price you add."
          />
        ) : (
          <div className="grid gap-6">
            {months.map(({ month, sales: list }) => {
              const totals = totalsFor(list, basisPoints);
              return (
                <section key={month} aria-label={monthLabel(month)} className="grid gap-2">
                  <h3 className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1">
                    <span className="text-base font-semibold text-foreground">{monthLabel(month)}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">
                      {formatPrice(totals.soldMinor)} sold · <span className="text-accent">{formatPrice(totals.shareMinor)} share</span>
                    </span>
                  </h3>
                  <ul className="grid gap-2">
                    {list.map((sale) => (
                      <SaleRow key={sale.key} sale={sale} basisPoints={basisPoints} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </AdminSection>

      {/* ------------------------------------------------ sold elsewhere */}
      <AdminSection
        title="Sold outside the website?"
        description="A set sold straight from Instagram or WhatsApp still counts. Add it here so the totals stay complete."
        divided
      >
        <details className="group rounded-2xl border border-border bg-surface open:shadow-soft">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            <Plus className="size-4 text-accent" aria-hidden="true" />
            Add a sale
            <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <StudioForm action={addOtherSaleAction} submitLabel="Add sale" className="border-t border-border p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="What was sold" htmlFor="other-description" className="sm:col-span-2">
                <TextInput id="other-description" name="description" placeholder="e.g. Pink chrome almond set" maxLength={200} required className="h-11 sm:h-10" />
              </Field>
              <Field label="Sold for" htmlFor="other-price">
                <RupeeInput id="other-price" label="Sold for" required />
              </Field>
              <Field label="Sold on" htmlFor="other-date">
                <TextInput id="other-date" type="date" name="date" defaultValue={today} max={today} required className="h-11 sm:h-10" />
              </Field>
              <Field label="Customer or note" htmlFor="other-note" optional className="sm:col-span-2">
                <TextInput id="other-note" name="note" placeholder="e.g. Ayesha, via Instagram" maxLength={500} className="h-11 sm:h-10" />
              </Field>
            </div>
          </StudioForm>
        </details>
      </AdminSection>

      {/* ------------------------------------------------ payments */}
      <AdminSection
        title="Share payments"
        description={payments.length ? `${formatPrice(paidMinor)} paid across ${payments.length} ${payments.length === 1 ? "payment" : "payments"}.` : "Each time the share is paid, record it above and it comes off what's owed."}
        divided
      >
        {payments.length > 0 && (
          <ul className="grid gap-2">
            {payments.map((payment) => (
              <li key={payment.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-border bg-surface p-4">
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="text-[15px] font-semibold tabular-nums">{formatPrice(payment.amountMinor)}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {[shortDate(payment.date, true), payment.note].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <QuickAction
                  action={deleteSharePaymentAction}
                  fields={{ id: payment.id }}
                  label="Remove"
                  pendingLabel="Removing…"
                  variant="ghost"
                  size="sm"
                  confirm={`Remove the ${formatPrice(payment.amountMinor)} payment from ${shortDate(payment.date, true)}?`}
                />
              </li>
            ))}
          </ul>
        )}
      </AdminSection>

      {/* ------------------------------------------------ percentage */}
      <AdminSection title="Share percentage" description="The website's share of every sale. Changing it recalculates all the totals." divided>
        <StudioForm action={setSharePercentAction} submitLabel="Save percentage" variant="secondary" className="max-w-xs">
          <Field label="Share" htmlFor="share-percent">
            <span className="relative block">
              <TextInput
                id="share-percent"
                name="percent"
                inputMode="decimal"
                defaultValue={String(basisPoints / 100)}
                required
                className="h-11 pr-9 tabular-nums sm:h-10"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
            </span>
          </Field>
        </StudioForm>
      </AdminSection>
    </div>
  );
}

function Stat({ label, value, accent, className }: { label: string; value: string; accent?: boolean; className?: string }) {
  return (
    <div className={cn("grid gap-1 rounded-2xl border border-border bg-surface p-4", className)}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className={cn("text-xl font-semibold tabular-nums sm:text-2xl", accent ? "text-accent" : "text-foreground")}>{value}</dd>
    </div>
  );
}

function SaleRow({ sale, basisPoints }: { sale: Sale; basisPoints: number }) {
  const missing = sale.priceMinor === null;
  const changed = sale.priceSet && sale.listedMinor !== null && sale.listedMinor !== sale.priceMinor;
  const details = [
    shortDate(sale.date, true),
    sale.customer,
    changed ? `website price ${formatPrice(sale.listedMinor)}` : null,
  ].filter(Boolean).join(" · ");

  return (
    <li className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-surface p-4", missing ? "border-warning/50" : "border-border")}>
      <span className="grid min-w-0 flex-1 basis-56 gap-1">
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <StatusPill tone={KIND_TONE[sale.kind]}>{SALE_KIND_LABELS[sale.kind]}</StatusPill>
          {sale.href ? (
            <Link href={sale.href} className="min-w-0 truncate text-[15px] font-medium text-foreground hover:text-accent">
              {sale.title}
            </Link>
          ) : (
            <span className="min-w-0 truncate text-[15px] font-medium text-foreground">{sale.title}</span>
          )}
        </span>
        <span className="truncate text-sm text-muted-foreground">{details}</span>
      </span>

      <span className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 sm:w-auto sm:justify-end">
        {sale.kind === "other" ? (
          <span className="px-1.5 text-[15px] font-semibold tabular-nums">{formatPrice(sale.priceMinor)}</span>
        ) : (
          <SoldPriceEditor
            action={setSoldPriceAction}
            kind={sale.kind}
            id={sale.sourceId}
            display={formatPrice(sale.priceMinor)}
            initial={rupeesInput(sale.priceMinor)}
            missing={missing}
            listed={sale.listedMinor !== null && sale.priceSet ? formatPrice(sale.listedMinor) : null}
          />
        )}
        {!missing && (
          <span className="text-sm tabular-nums text-accent">
            {formatPrice(shareOf(sale.priceMinor ?? 0, basisPoints))}
            <span className="text-muted-foreground"> share</span>
          </span>
        )}
        {sale.kind === "other" && (
          <QuickAction
            action={deleteOtherSaleAction}
            fields={{ id: sale.sourceId }}
            label="Remove"
            pendingLabel="Removing…"
            variant="ghost"
            size="sm"
            confirm={`Remove “${sale.title}” (${formatPrice(sale.priceMinor)})?`}
          />
        )}
      </span>
    </li>
  );
}
