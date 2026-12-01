import Link from "next/link";

import { cn } from "@/lib/utils";

/** Rounded filter chips that are real links, so every view has its own URL. */
export function FilterChips({
  items,
  label,
}: {
  items: { label: string; href: string; active: boolean; count?: number }[];
  label: string;
}) {
  return (
    <nav aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors",
            item.active
              ? "border-accent bg-accent-subtle text-accent"
              : "border-border bg-surface text-muted-foreground hover:border-accent/50 hover:text-foreground",
          )}
        >
          {item.label}
          {typeof item.count === "number" && item.count > 0 && (
            <span className={cn("rounded-full px-1.5 text-[11px] font-semibold tabular-nums", item.active ? "bg-accent text-accent-foreground" : "bg-surface-subtle")}>
              {item.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
