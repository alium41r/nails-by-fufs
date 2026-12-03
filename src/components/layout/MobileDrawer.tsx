"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, LayoutDashboard, Search, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";

import type { SiteIdentity } from "@/lib/site-content-schema";
import { HELP_NAV, MOBILE_NAV, isActivePath } from "@/config/navigation";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { whatsAppLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import { useIsAdmin } from "@/lib/use-is-admin";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  identity: SiteIdentity;
  whatsapp: string;
}

/**
 * The phone menu: search first, then the main pages as big, easy-to-tap rows,
 * then help, then a direct line to the studio.
 */
export function MobileDrawer({ isOpen, onClose, identity, whatsapp }: MobileDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const prevPathname = useRef(pathname);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const isAdmin = useIsAdmin();

  // Close when the route changes (not on first mount).
  useEffect(() => {
    if (prevPathname.current !== pathname) {
      prevPathname.current = pathname;
      onClose();
    }
  }, [pathname, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const trigger = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) onClose();
    };
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const elements = panelRef.current?.querySelectorAll<HTMLElement>(
        "a[href], button:not(:disabled), input:not(:disabled)",
      );
      const first = elements?.[0];
      const last = elements?.[elements.length - 1];
      if (event.shiftKey && document.activeElement === first && last) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last && first) {
        event.preventDefault();
        first.focus();
      }
    };

    desktop.addEventListener("change", closeOnDesktop);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener("change", closeOnDesktop);
      window.removeEventListener("keydown", onKeyDown);
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const chat = whatsAppLink(whatsapp, "Hi Fufs! I have a question.");

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div onClick={onClose} aria-hidden="true" className="fixed inset-0 bg-black/55 backdrop-blur-[2px] animate-fade" />

      <div
        ref={panelRef}
        id="storefront-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="relative z-10 flex h-dvh w-[min(21rem,86vw)] flex-col overflow-hidden rounded-r-3xl border-r border-border bg-surface shadow-lift"
        style={{ animation: "rise 0.35s cubic-bezier(0.22,1,0.36,1) both" }}
      >
        <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
          <Link href="/" onClick={onClose} className="font-display text-xl font-light tracking-[0.2em] text-foreground">
            {identity.name.toUpperCase()}
          </Link>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-foreground hover:bg-surface-subtle"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-4 pb-6">
          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              const q = query.trim();
              if (!q) return;
              router.push(`/search?q=${encodeURIComponent(q)}`);
              onClose();
            }}
            className="relative flex items-center"
          >
            <Search className="pointer-events-none absolute left-4 size-4 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search sets"
              aria-label="Search sets"
              className="h-12 w-full rounded-full border border-border bg-surface-subtle/60 pl-11 pr-4 text-base text-foreground placeholder:text-muted-foreground/70 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/15"
            />
          </form>

          {isAdmin && (
            <Link
              href="/admin"
              onClick={onClose}
              className="flex items-center gap-3 rounded-2xl border border-accent/40 bg-accent-subtle px-4 py-3 text-accent"
            >
              <LayoutDashboard className="size-5 shrink-0" aria-hidden="true" />
              <span className="text-sm font-semibold">Studio dashboard</span>
            </Link>
          )}

          <nav aria-label="Main" className="flex flex-col gap-1">
            {MOBILE_NAV.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex min-h-14 items-center justify-between gap-3 rounded-2xl px-4 transition-colors active:bg-surface-subtle",
                    active ? "bg-accent-subtle text-accent" : "text-foreground hover:bg-surface-subtle",
                  )}
                >
                  <span className="font-display text-[1.6rem] font-light leading-none">{item.label}</span>
                  <ArrowRight
                    className={cn(
                      "size-4 shrink-0 transition-transform group-hover:translate-x-0.5",
                      active ? "text-accent" : "text-muted-foreground group-hover:text-accent",
                    )}
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </nav>

          <nav aria-label="Help" className="grid grid-cols-2 gap-2 px-1">
            {HELP_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className="flex min-h-12 items-center justify-center rounded-xl border border-border/70 px-3 text-center text-sm text-foreground hover:border-accent/50 hover:text-accent active:bg-surface-subtle"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-border bg-surface-subtle/40 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {chat && (
            <a
              href={chat}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent text-xs font-medium uppercase tracking-[0.14em] text-accent-foreground hover:bg-accent-hover"
            >
              <WhatsAppIcon className="size-4" />
              Chat with Fufs
            </a>
          )}
          <div className="flex items-stretch gap-2">
            <InstallAppButton appName={identity.name} label="Get the app" className="min-w-0 flex-1 justify-center gap-2 whitespace-nowrap rounded-full px-3" />
            <ThemeToggle variant="pill" className="flex-1 justify-between" />
          </div>
        </div>
      </div>
    </div>
  );
}
