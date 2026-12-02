"use client";

import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Menu,
  MoreHorizontal,
  Package,
  Pencil,
  Receipt,
  Settings,
  ShoppingBag,
  Sparkles,
  Sun,
  Wallet,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";

export interface AdminCounts {
  /** New shop orders waiting for a first reply. */
  orders: number;
  /** New custom set requests. */
  custom: number;
  /** New booking requests. */
  bookings: number;
}

type NavKey = "today" | "orders" | "custom" | "bookings" | "sales" | "products" | "settings";

const NAV: { key: NavKey; href: string; label: string; icon: typeof Sun }[] = [
  { key: "today", href: "/admin", label: "Today", icon: Sun },
  { key: "orders", href: "/admin/orders", label: "Orders", icon: Receipt },
  { key: "custom", href: "/admin/custom-orders", label: "Custom requests", icon: Sparkles },
  { key: "bookings", href: "/admin/appointments", label: "Bookings", icon: CalendarDays },
  { key: "sales", href: "/admin/sales", label: "Sales", icon: Wallet },
  { key: "products", href: "/admin/catalogue", label: "Products", icon: Package },
  { key: "settings", href: "/admin/content", label: "Website & settings", icon: Settings },
];

function activeKey(pathname: string): NavKey {
  if (pathname.startsWith("/admin/orders")) return "orders";
  if (pathname.startsWith("/admin/custom-orders")) return "custom";
  if (pathname.startsWith("/admin/appointments")) return "bookings";
  if (pathname.startsWith("/admin/sales")) return "sales";
  if (["/admin/catalogue", "/admin/products", "/admin/collections"].some((path) => pathname.startsWith(path))) return "products";
  if (pathname.startsWith("/admin/content")) return "settings";
  return "today";
}

function Badge({ value, className }: { value: number; className?: string }) {
  if (value <= 0) return null;
  return (
    <span
      className={cn(
        "inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-semibold leading-none text-accent-foreground tabular-nums",
        className,
      )}
    >
      {value > 99 ? "99+" : value}
      <span className="sr-only"> waiting for a reply</span>
    </span>
  );
}

function StudioMark() {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-subtle text-accent">
      <Sparkles size={17} aria-hidden="true" />
    </span>
  );
}

export function AdminSidebar({
  email,
  signOut,
  counts,
}: {
  email: string | null;
  signOut: React.ReactNode;
  counts: AdminCounts;
}) {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const drawerId = useId();
  const close = () => drawer.current?.close();
  const active = activeKey(pathname);
  const badge: Partial<Record<NavKey, number>> = {
    today: counts.orders + counts.custom + counts.bookings,
    orders: counts.orders,
    custom: counts.custom,
    bookings: counts.bookings,
  };

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onResize = () => {
      if (desktop.matches) drawer.current?.close();
    };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);

  const currentLabel = NAV.find((item) => item.key === active)?.label ?? "Today";

  function navigation() {
    return (
      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4" aria-label="Studio">
        {NAV.map(({ key, href, label, icon: Icon }) => {
          const current = active === key;
          return (
            <Link
              key={key}
              href={href}
              onClick={close}
              aria-current={current ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent",
                current ? "bg-accent-subtle text-foreground" : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
              )}
            >
              <Icon className={cn("size-[18px] shrink-0", current && "text-accent")} aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {key !== "today" && <Badge value={badge[key] ?? 0} />}
            </Link>
          );
        })}

        <div className="mt-auto grid gap-1 border-t border-border pt-4">
          <Link href="/?studio=1" onClick={close} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-accent hover:bg-accent-subtle">
            <Pencil className="size-[18px]" aria-hidden="true" />
            Edit shop on the page
          </Link>
          <Link href="/" onClick={close} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground hover:bg-surface-subtle hover:text-foreground">
            <ShoppingBag className="size-[18px]" aria-hidden="true" />
            View shop
          </Link>
          <InstallAppButton
            appName="Fufs Studio"
            label="Install the studio app"
            hint="Open your studio in one tap"
            className="my-1 w-full rounded-xl"
          />
          {email && <p className="truncate px-3 pt-2 text-xs text-muted-foreground" title={email}>{email}</p>}
          {signOut}
        </div>
      </nav>
    );
  }

  const tabs: { key: NavKey | "more"; href?: string; label: string; icon: typeof Sun; count: number }[] = [
    { key: "today", href: "/admin", label: "Today", icon: Sun, count: 0 },
    { key: "orders", href: "/admin/orders", label: "Orders", icon: Receipt, count: counts.orders },
    { key: "bookings", href: "/admin/appointments", label: "Bookings", icon: CalendarDays, count: counts.bookings },
    { key: "products", href: "/admin/catalogue", label: "Products", icon: Package, count: 0 },
    { key: "more", label: "More", icon: MoreHorizontal, count: counts.custom },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => drawer.current?.showModal()}
          aria-haspopup="dialog"
          aria-controls={drawerId}
          className="-ml-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-xl hover:bg-surface-subtle"
        >
          <Menu className="size-5" aria-hidden="true" />
          <span className="sr-only">Open menu</span>
        </button>
        <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{currentLabel}</span>
        <Link href="/" className="shrink-0 text-sm font-medium text-muted-foreground hover:text-accent">View shop</Link>
      </header>

      <dialog
        key={pathname}
        id={drawerId}
        ref={drawer}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        aria-label="Studio menu"
        className="fixed inset-0 m-0 h-dvh max-h-none w-[min(20rem,88vw)] max-w-none border-r border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50 lg:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex min-h-14 items-center justify-between gap-3 border-b border-border px-4">
            <span className="flex items-center gap-2 text-sm font-semibold"><StudioMark /> Your studio</span>
            <button type="button" onClick={close} className="grid size-11 place-items-center rounded-xl hover:bg-surface-subtle">
              <X className="size-5" aria-hidden="true" />
              <span className="sr-only">Close menu</span>
            </button>
          </div>
          {navigation()}
        </div>
      </dialog>

      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <Link href="/admin" className="flex min-h-[4.5rem] items-center gap-3 border-b border-border px-5 text-sm font-semibold">
          <StudioMark />
          Your studio
        </Link>
        {navigation()}
      </aside>

      {/* Phone tab bar: the four screens used every day, and More for the rest. */}
      <nav
        aria-label="Studio tabs"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {tabs.map(({ key, href, label, icon: Icon, count }) => {
            const current = key !== "more" && active === key;
            const inner = (
              <>
                <span className="relative">
                  <Icon className={cn("size-[22px]", current ? "text-accent" : "text-muted-foreground")} aria-hidden="true" />
                  <Badge value={count} className="absolute -right-3 -top-1.5 min-w-4 px-1 text-[10px]" />
                </span>
                <span className={cn("text-[11px] font-medium", current ? "text-foreground" : "text-muted-foreground")}>{label}</span>
              </>
            );
            const classes = "flex min-h-14 w-full flex-col items-center justify-center gap-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";
            return (
              <li key={key}>
                {href ? (
                  <Link href={href} aria-current={current ? "page" : undefined} className={classes}>{inner}</Link>
                ) : (
                  <button type="button" onClick={() => drawer.current?.showModal()} aria-haspopup="dialog" aria-controls={drawerId} className={classes}>
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
