import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbsProps extends React.HTMLAttributes<HTMLElement> {
  items: BreadcrumbItem[];
}

/**
 * A quiet "Shop / Collection" trail.
 *
 * Any item with an `href` is a link — including the last one, so a product page
 * can end the trail on its collection without repeating the product's own name.
 * An item without an `href` is the current page and is marked `aria-current`.
 */
export function Breadcrumbs({ items, className, ...props }: BreadcrumbsProps) {
  const visible = items.filter((item) => item.label.trim() !== "");

  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0 text-xs text-muted-foreground", className)} {...props}>
      <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        {visible.map((item, index) => {
          const isLast = index === visible.length - 1;

          return (
            <li key={`${item.label}-${index}`} className="inline-flex min-w-0 items-center gap-2">
              {item.href ? (
                <Link
                  href={item.href}
                  className="rounded-full py-1 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="truncate text-foreground" aria-current="page">
                  {item.label}
                </span>
              )}

              {!isLast && (
                <span aria-hidden="true" className="text-muted-foreground/50">
                  /
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
