"use client";

import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  LayoutDashboard,
  Menu,
  Package,
  Pencil,
  Receipt,
  Settings,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";

const navGroups = [
  {
    label: "Requests",
    items: [
      { href: "/admin/orders", label: "Shop orders", icon: Receipt },
      { href: "/admin/custom-orders", label: "Custom orders", icon: Sparkles },
      { href: "/admin/appointments", label: "Appointments", icon: CalendarDays },
    ],
  },
  {
    label: "Storefront",
    items: [
      { href: "/admin/catalogue", label: "Products & collections", icon: Package },
      { href: "/admin/content", label: "Website & settings", icon: Settings },
    ],
  },
];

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
}: {
  email: string | null;
  signOut: React.ReactNode;
}) {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const drawerId = useId();
  const close = () => drawer.current?.close();

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onResize = () => {
      if (desktop.matches) drawer.current?.close();
    };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);

  const activeHref = ["/admin/products/", "/admin/collections/"].some((path) => pathname.startsWith(path))
    ? "/admin/catalogue"
    : navGroups.flatMap((group) => group.items).find(({ href }) =>
        pathname === href || pathname.startsWith(`${href}/`),
      )?.href ?? "/admin";

  const currentLabel = navGroups.flatMap((group) => group.items).find((item) => item.href === activeHref)?.label
    ?? "Overview";

  function navItem({ href, label, icon: Icon }: (typeof navGroups)[number]["items"][number]) {
    const active = activeHref === href;
    return (
      <Link
        key={href}
        href={href}
        onClick={close}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent",
          active
            ? "bg-accent-subtle text-foreground"
            : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
        )}
      >
        <Icon className={cn("size-[17px] shrink-0", active && "text-accent")} aria-hidden="true" />
        {label}
      </Link>
    );
  }

  function navigation() {
    return (
      <nav className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4" aria-label="Control Center">
        {navItem({ href: "/admin", label: "Overview", icon: LayoutDashboard })}
        {navGroups.map(({ label, items }) => (
          <div key={label} className="grid gap-1">
            <p className="px-3 pb-1 text-xs font-semibold text-muted-foreground">{label}</p>
            {items.map(navItem)}
          </div>
        ))}
        <div className="mt-auto grid gap-1 border-t border-border pt-4">
          <Link href="/?studio=1" onClick={close} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-accent hover:bg-accent-subtle">
            <Pencil className="size-[17px]" aria-hidden="true" />
            Edit storefront
          </Link>
          <Link href="/" onClick={close} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:bg-surface-subtle hover:text-foreground">
            <ShoppingBag className="size-[17px]" aria-hidden="true" />
            View storefront
          </Link>
          {email && <p className="truncate px-3 pt-2 text-xs text-muted-foreground" title={email}>{email}</p>}
          {signOut}
        </div>
      </nav>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-surface px-4 lg:hidden">
        <button
          type="button"
          onClick={() => drawer.current?.showModal()}
          aria-haspopup="dialog"
          aria-controls={drawerId}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-border hover:bg-surface-subtle"
        >
          <Menu className="size-5" aria-hidden="true" />
          <span className="sr-only">Open menu</span>
        </button>
        <div className="flex min-w-0 flex-col">
          <span className="text-xs font-medium text-muted-foreground">Control Center</span>
          <span className="truncate text-sm font-semibold">{currentLabel}</span>
        </div>
      </header>

      <dialog
        key={pathname}
        id={drawerId}
        ref={drawer}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        aria-label="Control Center menu"
        className="fixed inset-0 m-0 h-dvh max-h-none w-[min(20rem,90vw)] max-w-none border-r border-border bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50 lg:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex min-h-16 items-center justify-between gap-3 border-b border-border px-4">
            <span className="flex items-center gap-2 text-sm font-semibold"><StudioMark /> Control Center</span>
            <button type="button" onClick={close} className="grid size-11 place-items-center rounded-lg hover:bg-surface-subtle">
              <X className="size-5" aria-hidden="true" />
              <span className="sr-only">Close menu</span>
            </button>
          </div>
          {navigation()}
        </div>
      </dialog>

      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <Link href="/admin" className="flex min-h-[4.75rem] items-center gap-3 border-b border-border px-5 text-sm font-semibold">
          <StudioMark />
          Control Center
        </Link>
        {navigation()}
      </aside>
    </>
  );
}
