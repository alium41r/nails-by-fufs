import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * One thing on the Today board: who, what, how long ago, and the buttons that
 * deal with it without opening anything. The name links to the full details.
 */
export function TodayCard({
  href,
  kind,
  title,
  detail,
  meta,
  highlight,
  actions,
  className,
}: {
  href: string;
  /** "Order", "Custom set", "Booking" — a small tag so mixed lists read at a glance. */
  kind?: string;
  title: string;
  detail?: React.ReactNode;
  meta?: React.ReactNode;
  /** A short warning line, e.g. "Needed in 3 days". */
  highlight?: string | null;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <li className={cn("grid gap-3 rounded-2xl border border-border bg-surface p-4 animate-rise", className)}>
      <Link href={href} className="group -m-1 flex items-start gap-3 rounded-xl p-1 focus-visible:outline-2 focus-visible:outline-accent">
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {kind && <span className="text-[11px] font-semibold uppercase tracking-wide text-accent">{kind}</span>}
            {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
          </span>
          <span className="truncate text-[15px] font-semibold text-foreground group-hover:text-accent">{title}</span>
          {detail && <span className="text-sm leading-snug text-muted-foreground">{detail}</span>}
          {highlight && (
            <span className="mt-1 w-fit rounded-full bg-warning-subtle px-2.5 py-0.5 text-xs font-semibold text-warning">{highlight}</span>
          )}
        </span>
        <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">Open details</span>
      </Link>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </li>
  );
}

export function TodaySection({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="grid gap-0.5">
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function CaughtUp({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="grid place-items-center gap-1 rounded-2xl border border-dashed border-border bg-surface-subtle/40 px-6 py-8 text-center">
      <p className="text-[15px] font-semibold text-foreground">{title}</p>
      {detail && <p className="max-w-sm text-sm text-muted-foreground">{detail}</p>}
    </div>
  );
}
