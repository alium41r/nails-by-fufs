"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { NavItem, SiteIdentity } from "@/lib/site-content-schema";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { X, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  identity: SiteIdentity;
  /**
   * The drawer's navigation, owner-managed.
   *
   * This component used to declare its own nine-item `drawerLinks` array and
   * ignore the shared config entirely, so the mobile menu silently disagreed with
   * the desktop one. It now renders the `site.nav.mobile` document — the same list
   * the config had, promoted to something the owner controls — and keeps its own
   * extra three items there rather than in code.
   */
  nav: NavItem[];
}

export function MobileDrawer({ isOpen, onClose, identity, nav }: MobileDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const prevPathname = useRef(pathname);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [mobileQuery, setMobileQuery] = useState("");

  // Close ONLY when pathname actually changes (not on initial mount or onClose identity change)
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
    const closeOnDesktop = () => { if (desktop.matches) onClose(); };
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const elements = panelRef.current?.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input:not(:disabled)");
        const first = elements?.[0];
        const last = elements?.[elements.length - 1];
        const current = document.activeElement;
        if (e.shiftKey && current === first && last) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && current === last && first) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    desktop.addEventListener("change", closeOnDesktop);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener("change", closeOnDesktop);
      window.removeEventListener("keydown", handleKeyDown);
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-200"
      />

      {/* Drawer Panel */}
      <div
        ref={panelRef}
        id="storefront-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation Menu"
        className={cn(
          "relative z-10 h-full w-full max-w-xs sm:max-w-sm bg-surface border-r border-border",
          "p-6 flex flex-col justify-between shadow-2xl",
          "transition-transform duration-200 ease-out"
        )}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between pb-6 border-b border-border">
          <Link href="/" onClick={onClose} className="inline-block">
            <span
              className={cn(
                "font-display font-light text-xl tracking-[0.18em] transition-colors",
                pathname === "/" ? "text-accent" : "text-foreground"
              )}
            >
              {identity.name.toUpperCase()}
            </span>
          </Link>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-11 w-11 items-center justify-center text-foreground hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mobile Search & Navigation */}
        <div className="flex-1 py-4 overflow-y-auto flex flex-col gap-5">
          {/* Drawer Search Box */}
          <div className="flex flex-col gap-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (mobileQuery.trim()) {
                  router.push(`/search?q=${encodeURIComponent(mobileQuery.trim())}`);
                  onClose();
                }
              }}
              className="relative flex items-center"
            >
              <Search className="absolute left-3 h-4 w-4 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                value={mobileQuery}
                onChange={(e) => setMobileQuery(e.target.value)}
                placeholder="Search press-on sets..."
                aria-label="Search sets in mobile menu"
                className={cn(
                  "w-full h-11 pl-9 pr-3 bg-surface-subtle/60 text-foreground placeholder:text-muted-foreground/60 text-xs font-sans",
                  "border border-border rounded-xs",
                  "focus-visible:outline-none focus-visible:border-accent focus-visible:ring-1 focus-visible:ring-accent"
                )}
              />
            </form>

            {/* Curated Discovery Tags (3-4 items) */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono mr-0.5">
                Explore:
              </span>
              {["Almond", "Cherry", "Glazed", "Core Edit"].map((tag) => (
                <Link
                  key={tag}
                  href={`/search?q=${encodeURIComponent(tag)}`}
                  onClick={onClose}
                  className="text-[10px] px-2 py-1 bg-surface-subtle text-foreground hover:text-accent border border-border/70 rounded-xs transition-colors"
                >
                  {tag}
                </Link>
              ))}
            </div>
          </div>

          <div className="h-px bg-border/80" />

          {/* Drawer Navigation Links */}
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            {nav.filter((item) => item.enabled).map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={onClose}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "min-h-[44px] flex items-center px-3 text-sm font-medium tracking-[0.14em] uppercase transition-colors rounded-xs",
                    isActive
                      ? "text-accent font-semibold bg-accent-subtle/50"
                      : "text-foreground hover:text-accent hover:bg-surface-subtle"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Drawer Footer with Theme Toggle */}
        <div className="pt-6 border-t border-border flex flex-col gap-4">
          <ThemeToggle variant="pill" className="w-full justify-between" />

          <p className="text-[11px] text-muted-foreground tracking-wider uppercase">
            {identity.mobileTagline}
          </p>
        </div>
      </div>
    </div>
  );
}
