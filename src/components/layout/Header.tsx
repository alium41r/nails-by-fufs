"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Menu, ShoppingBag } from "lucide-react";

import type { SiteIdentity } from "@/lib/site-content-schema";
import type { CatalogueProduct } from "@/lib/catalogue";
import { PRIMARY_NAV, isActivePath } from "@/config/navigation";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useCart } from "@/providers/CartProvider";
import { useIsAdmin } from "@/lib/use-is-admin";
import { cn } from "@/lib/utils";
import { Container } from "./Container";
import { MobileDrawer } from "./MobileDrawer";
import { HeaderSearch } from "./HeaderSearch";

export interface HeaderProps {
  products: CatalogueProduct[];
  identity: SiteIdentity;
  /** The studio's WhatsApp number, for the mobile menu's chat button. */
  whatsapp: string;
}

/**
 * The storefront header.
 *
 * Four journeys on the left (shop, custom, book, size), the wordmark in the
 * centre, and search / theme / bag on the right. It turns to frosted glass once
 * the page scrolls so photography can pass underneath without the bar feeling
 * heavy.
 */
export function Header({ products, identity, whatsapp }: HeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { totalItems, hydrated } = useCart();
  const isAdmin = useIsAdmin();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const openDrawer = React.useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = React.useCallback(() => setDrawerOpen(false), []);
  const count = hydrated ? totalItems : 0;

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 w-full border-b transition-[background-color,border-color,box-shadow] duration-300",
          scrolled ? "glass border-border/70 shadow-soft" : "border-transparent bg-background",
        )}
      >
        <Container size="wide">
          <div className="grid h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:h-[4.5rem] sm:gap-4">
            {/* Left: menu (mobile) / primary navigation (desktop) */}
            <div className="flex items-center">
              <button
                type="button"
                onClick={openDrawer}
                aria-label="Open menu"
                aria-expanded={drawerOpen}
                aria-controls={drawerOpen ? "storefront-navigation" : undefined}
                className="-ml-2 inline-flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface-subtle lg:hidden"
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>

              <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
                {PRIMARY_NAV.map((item) => {
                  const active = isActivePath(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative rounded-full px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors",
                        active ? "text-accent" : "text-foreground/75 hover:bg-surface-subtle hover:text-foreground",
                      )}
                    >
                      {item.label}
                      {active && (
                        <span aria-hidden="true" className="absolute inset-x-3.5 -bottom-0.5 h-px bg-accent" />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Centre: wordmark */}
            <Link href="/" className="group flex flex-col items-center text-center" aria-label={`${identity.name} home`}>
              <span className="whitespace-nowrap font-display text-[clamp(1.05rem,5.2vw,1.35rem)] font-light tracking-[0.2em] text-foreground transition-colors group-hover:text-accent sm:text-2xl sm:tracking-[0.22em] lg:text-[1.75rem]">
                {identity.name.toUpperCase()}
              </span>
              {identity.tagline && (
                <span className="-mt-0.5 hidden text-[9px] uppercase tracking-[0.32em] text-muted-foreground sm:block">
                  {identity.tagline}
                </span>
              )}
            </Link>

            {/* Right: utilities */}
            <div className="flex items-center justify-end gap-0.5 sm:gap-1">
              <HeaderSearch products={products} />
              {isAdmin && (
                <Link
                  href="/admin"
                  aria-label="Open your studio dashboard"
                  title="Studio dashboard"
                  className="hidden size-11 items-center justify-center rounded-full bg-accent-subtle text-accent transition-colors hover:bg-accent hover:text-accent-foreground lg:inline-flex animate-fade"
                >
                  <LayoutDashboard className="size-[18px]" aria-hidden="true" />
                </Link>
              )}
              <div className="hidden lg:flex">
                <ThemeToggle />
              </div>
              <Link
                href="/cart"
                aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`}
                className="relative -mr-2 inline-flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-surface-subtle sm:mr-0"
              >
                <ShoppingBag className="size-5" aria-hidden="true" />
                {count > 0 && (
                  <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-none text-accent-foreground animate-fade">
                    {count}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </Container>
      </header>

      <MobileDrawer isOpen={drawerOpen} onClose={closeDrawer} identity={identity} whatsapp={whatsapp} />
    </>
  );
}
