import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";

import { AdminEmptyState, AdminPageHeader, StatusPill, type StatusTone } from "@/components/admin/ui/primitives";
import { AdminButton, TextInput, adminButtonClass } from "@/components/admin/ui/controls";
import { cn } from "@/lib/utils";

export interface QueueItem {
  id: string;
  href: string;
  title: string;
  subtitle: string;
  meta?: string;
  status: { label: string; tone: StatusTone };
}

export function queueHref(path: string, params: Record<string, string | number | undefined> = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, String(value));
  }
  return search.size ? `${path}?${search}` : path;
}

export function queuePage(value: string | undefined) {
  return typeof value === "string" && /^\d{1,5}$/.test(value) ? Math.max(1, Number(value)) : 1;
}

export const QUEUE_PAGE_SIZE = 30;

export function QueuePagination({ page, next, href }: { page: number; next: boolean; href: (page: number) => string }) {
  if (page === 1 && !next) return null;
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm text-muted-foreground">Page {page}</span>
      <div className="flex items-center gap-2">
        {page > 1 && <Link href={href(page - 1)} className={adminButtonClass("secondary", "sm")}>Previous</Link>}
        {next && <Link href={href(page + 1)} className={adminButtonClass("secondary", "sm")}>Next</Link>}
      </div>
    </nav>
  );
}

export function AdminQueue({
  title,
  description,
  items,
  searchAction,
  status,
  statuses,
  query,
  searchPlaceholder,
  emptyTitle,
  emptyDescription,
  page,
  next,
}: {
  title: string;
  description: string;
  items: QueueItem[];
  searchAction: string;
  status: string;
  statuses: { value: string; label: string }[];
  query: string;
  searchPlaceholder: string;
  emptyTitle: string;
  emptyDescription: string;
  page: number;
  next: boolean;
}) {
  const href = (newStatus: string, newPage = 1) => queueHref(searchAction, { q: query, status: newStatus, page: newPage > 1 ? newPage : undefined });
  return (
    <div className="grid gap-5">
      <AdminPageHeader title={title} description={description} />

      <div className="grid gap-4 rounded-xl border border-border bg-surface p-3 sm:p-4">
        <nav className="flex flex-wrap gap-1.5" aria-label={`${title} status`}>
          {[{ value: "", label: "All" }, ...statuses].map(({ value, label }) => (
            <Link
              key={value}
              href={href(value)}
              aria-current={value === status ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium",
                value === status ? "bg-accent-subtle text-foreground" : "text-muted-foreground hover:bg-surface-subtle",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <Form action={searchAction} className="flex items-center gap-2" key={`${status}/${query}`}>
          {status && <input type="hidden" name="status" value={status} />}
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <TextInput type="search" name="q" defaultValue={query} placeholder={searchPlaceholder} aria-label={searchPlaceholder} className="pl-9" />
          </div>
          <AdminButton type="submit" size="sm">Search</AdminButton>
          {query && (
            <Link href={queueHref(searchAction, { status })} className={adminButtonClass("ghost", "sm")}>Clear</Link>
          )}
        </Form>
      </div>

      {items.length === 0 ? (
        <AdminEmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={item.href} className="group flex items-start justify-between gap-3 px-4 py-4 hover:bg-surface-subtle/50 sm:items-center">
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="text-sm font-semibold text-foreground group-hover:text-accent">{item.title}</span>
                  <span className="break-words text-sm text-muted-foreground">{item.subtitle}</span>
                  {item.meta && <span className="text-xs text-muted-foreground sm:hidden">{item.meta}</span>}
                </span>
                {item.meta && <span className="hidden shrink-0 text-sm text-muted-foreground sm:block">{item.meta}</span>}
                <StatusPill tone={item.status.tone}>{item.status.label}</StatusPill>
                <span className="hidden text-sm font-medium text-accent lg:block">Open</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <QueuePagination page={page} next={next} href={(newPage) => href(status, newPage)} />
    </div>
  );
}
