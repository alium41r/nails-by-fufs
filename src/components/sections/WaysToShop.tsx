import React from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarHeart, Palette, ShoppingBag } from "lucide-react";

import { Container } from "@/components/layout/Container";

const WAYS = [
  {
    href: "/shop",
    icon: ShoppingBag,
    title: "Ready to wear",
    description: "Pick a finished design, choose your size and it's made for you.",
    action: "Shop sets",
  },
  {
    href: "/custom",
    icon: Palette,
    title: "Made just for you",
    description: "Share a photo or an idea and Fufs designs a set around it.",
    action: "Request a custom set",
  },
  {
    href: "/book-appointment",
    icon: CalendarHeart,
    title: "Done in the studio",
    description: "Pick an open time and have your set applied in Lahore.",
    action: "Book a time",
  },
];

/**
 * The three ways to get a set, straight under the hero, so a first-time visitor
 * knows in one glance which door is theirs.
 */
export function WaysToShop() {
  return (
    <section aria-labelledby="ways-heading" className="pb-14 sm:pb-20">
      <Container size="wide">
        <h2 id="ways-heading" className="sr-only">Three ways to get your nails done</h2>
        <ul className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
          {WAYS.map(({ href, icon: Icon, title, description, action }, index) => (
            <li key={href} className="animate-rise" style={{ animationDelay: `${80 + index * 70}ms` }}>
              <Link
                href={href}
                className="group card-soft flex h-full items-start gap-4 p-5 transition-[border-color,background-color,box-shadow] duration-300 hover:border-accent/50 hover:bg-surface hover:shadow-soft sm:p-6"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-subtle text-accent transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-display text-2xl font-light leading-tight text-foreground">{title}</span>
                  <span className="text-sm leading-relaxed text-muted-foreground">{description}</span>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium uppercase tracking-[0.14em] text-accent">
                    {action}
                    <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
