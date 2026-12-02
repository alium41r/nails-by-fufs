import React from "react";
import Link from "next/link";
import type { CartLine } from "@/lib/cart-view";
import { ImagePlaceholder } from "@/components/media/ImagePlaceholder";
import { cn } from "@/lib/utils";
import { PageText } from "@/components/studio/InlineEdit";

interface CheckoutSummaryProps {
  items: CartLine[];
  /** Display-only total string. The authoritative total is computed server-side. */
  total: string;
  className?: string;
}

/**
 * The bag at a glance beside the checkout form: thumbnails, options, total.
 * Always open — a bag is a handful of sets, so there is nothing to collapse.
 */
export function CheckoutSummary({ items, total, className }: CheckoutSummaryProps) {
  return (
    <section aria-labelledby="checkout-summary-heading" className={cn("card flex flex-col gap-4 p-4 sm:p-6", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="checkout-summary-heading" className="eyebrow text-accent"><PageText id="checkout.summary.title" label="Title">
          Your order
        </PageText></h2>
        <Link href="/cart" className="text-sm text-muted-foreground underline-offset-4 hover:text-accent hover:underline"><PageText id="checkout.summary.edit" label="Link">
          Edit bag
        </PageText></Link>
      </div>

      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <div className="relative w-14 shrink-0">
              <ImagePlaceholder
                src={item.photoUrl}
                alt=""
                ratio="portrait"
                sizes="56px"
                label={item.name.charAt(0)}
                className="rounded-xl p-1"
              />
              {item.quantity > 1 && (
                <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1 text-[10px] font-semibold text-background">
                  <span className="sr-only">Quantity </span>
                  {item.quantity}
                </span>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-display text-lg font-light leading-snug text-foreground">{item.name}</span>
              <span className="text-xs text-muted-foreground">
                Size {item.sizeLabel} · {item.length}
                {item.quantity > 1 ? ` · ×${item.quantity}` : ""}
              </span>
            </div>
            <span className="shrink-0 text-sm font-medium text-foreground">{item.price}</span>
          </li>
        ))}
      </ul>

      <div className="flex items-baseline justify-between gap-3 border-t border-border pt-4">
        <span className="text-sm text-muted-foreground"><PageText id="checkout.summary.total" label="Label">Total for your sets</PageText></span>
        <span className="text-lg font-semibold text-foreground">{total}</span>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground"><PageText id="checkout.summary.note" label="Note">
        Delivery is confirmed with you by message. Nothing is charged on this site.
      </PageText></p>
    </section>
  );
}
