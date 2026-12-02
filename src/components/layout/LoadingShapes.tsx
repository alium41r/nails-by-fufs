import { Menu, Search, ShoppingBag } from "lucide-react";

import { PRIMARY_NAV } from "@/config/navigation";
import type { AnnouncementContent, SiteIdentity } from "@/lib/site-content-schema";
import { cn } from "@/lib/utils";
import { Container } from "./Container";

/**
 * Route loading screens.
 *
 * Every storefront page renders its own header and footer, so while the next
 * page loads, this component stands in for the whole page. Two rules keep the
 * swap calm:
 *
 * 1. **The chrome is an exact, static copy of the real header** — same grid,
 *    same links, same icons, same sizes — so nothing at the top of the screen
 *    moves or blinks when the real page arrives.
 * 2. **Each page gets a skeleton in its own shape** (homepage hero, product
 *    grid, product page, a form, a tracker…), and the skeleton waits a beat
 *    before fading in, so a fast navigation shows no grey boxes at all.
 *
 * This file has no server-only imports so the bag can reuse `CartLoading` in
 * the browser. `StorefrontRouteLoading` (the route-level wrapper) supplies the
 * owner's real announcement bar and shop name, so the chrome matches exactly.
 */
export type LoadingVariant =
  | "home"
  | "browse"
  | "product"
  | "text"
  | "cart"
  | "form"
  | "tool"
  | "track";

function Bone({ className }: { className: string }) {
  return <div aria-hidden="true" className={cn("skeleton", className)} />;
}

/* -------------------------------------------------------------------------- */
/* Chrome                                                                      */
/* -------------------------------------------------------------------------- */

/** A non-interactive copy of `Header` (src/components/layout/Header.tsx). */
function StaticHeader({ identity }: { identity: Pick<SiteIdentity, "name" | "tagline"> }) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-transparent bg-background" aria-hidden="true">
      <Container size="wide">
        <div className="grid h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:h-[4.5rem] sm:gap-4">
          <div className="flex items-center">
            <span className="-ml-2 inline-flex size-11 items-center justify-center text-foreground lg:hidden">
              <Menu className="size-5" />
            </span>
            <nav className="hidden items-center gap-1 lg:flex">
              {PRIMARY_NAV.map((item) => (
                <span
                  key={item.href}
                  className="rounded-full px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-foreground/75"
                >
                  {item.label}
                </span>
              ))}
            </nav>
          </div>

          <div className="flex flex-col items-center text-center">
            <span className="whitespace-nowrap font-display text-[clamp(1.05rem,5.2vw,1.35rem)] font-light tracking-[0.2em] text-foreground sm:text-2xl sm:tracking-[0.22em] lg:text-[1.75rem]">
              {identity.name.toUpperCase()}
            </span>
            {identity.tagline && (
              <span className="-mt-0.5 hidden text-[9px] uppercase tracking-[0.32em] text-muted-foreground sm:block">
                {identity.tagline}
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-0.5 sm:gap-1">
            <span className="inline-flex size-11 items-center justify-center text-foreground">
              <Search className="size-[18px]" />
            </span>
            <span className="hidden size-11 lg:inline-flex" />
            <span className="-mr-2 inline-flex size-11 items-center justify-center text-foreground sm:mr-0">
              <ShoppingBag className="size-5" />
            </span>
          </div>
        </div>
      </Container>
    </header>
  );
}

/** A non-interactive copy of `AnnouncementBar`. */
function StaticAnnouncement({ announcement }: { announcement: AnnouncementContent }) {
  if (!announcement.enabled || !announcement.text) return null;
  return (
    <div aria-hidden="true" className="w-full bg-accent text-accent-foreground">
      <Container size="wide">
        <div className="flex h-8 items-center justify-center px-2 text-center sm:h-9">
          <span className="text-[10px] font-medium uppercase tracking-[0.16em] sm:text-[11px]">
            {announcement.text}
          </span>
        </div>
      </Container>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Building blocks                                                             */
/* -------------------------------------------------------------------------- */

function Crumbs() {
  return <Bone className="h-3 w-28 rounded-full" />;
}

function Heading({ centered = false, wide = false }: { centered?: boolean; wide?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-3", centered && "items-center")}>
      <Bone className="h-3 w-24 rounded-full" />
      <Bone className={cn("h-10 max-w-full rounded-2xl sm:h-12", wide ? "w-[28rem]" : "w-72")} />
      <Bone className="h-4 w-[26rem] max-w-full rounded-full" />
    </div>
  );
}

function ProductCards({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className={cn("flex-col gap-3", index >= 6 ? "hidden lg:flex" : index >= 4 ? "hidden md:flex" : "flex")}
        >
          <Bone className="aspect-[4/5] w-full rounded-2xl" />
          <Bone className="h-5 w-3/4 rounded-full" />
          <Bone className="h-3 w-1/2 rounded-full" />
          <Bone className="h-4 w-1/3 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function StepBar() {
  return (
    <div className="grid grid-cols-3 gap-3">
      {[0, 1, 2].map((step) => (
        <div key={step} className="flex flex-col gap-2">
          <Bone className={cn("h-1 w-full rounded-full", step === 0 && "bg-accent/40")} />
          <Bone className="h-3 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function Field({ tall = false }: { tall?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <Bone className="h-3.5 w-28 rounded-full" />
      <Bone className={cn("w-full rounded-xl", tall ? "h-28" : "h-12")} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page shapes                                                                 */
/* -------------------------------------------------------------------------- */

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-14 pb-16 pt-6 sm:pt-10 lg:pt-14">
      <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 lg:gap-14">
        <div className="flex flex-col gap-5 md:col-span-6">
          <Bone className="h-7 w-48 rounded-full" />
          <Bone className="h-12 w-4/5 rounded-2xl sm:h-16" />
          <Bone className="h-12 w-3/5 rounded-2xl sm:h-16" />
          <Bone className="h-4 w-full max-w-md rounded-full" />
          <Bone className="h-4 w-2/3 max-w-sm rounded-full" />
          <div className="flex flex-col gap-3 pt-3 sm:flex-row">
            <Bone className="h-[52px] w-full rounded-full sm:w-44" />
            <Bone className="h-[52px] w-full rounded-full sm:w-52" />
          </div>
        </div>
        <Bone className="mx-auto aspect-[4/5] w-full max-w-md rounded-[1.75rem] md:col-span-6 md:max-w-none" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
        {[0, 1, 2].map((card) => (
          <Bone key={card} className="h-32 rounded-[1.25rem]" />
        ))}
      </div>
    </div>
  );
}

function BrowseSkeleton() {
  return (
    <div className="flex flex-col gap-7 pb-16 pt-8 sm:pt-12">
      <Heading />
      <div className="no-scrollbar flex gap-2 overflow-hidden">
        {["w-24", "w-32", "w-36", "w-36"].map((width, index) => (
          <Bone key={index} className={cn("h-11 shrink-0 rounded-full", width)} />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <Bone className="h-4 w-16 rounded-full" />
        <Bone className="h-11 w-24 rounded-full" />
      </div>
      <ProductCards />
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="flex flex-col gap-6 pb-16 pt-6 sm:pt-10">
      <Crumbs />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-14">
        <div className="flex flex-col gap-3 lg:col-span-7">
          <Bone className="aspect-[4/5] w-full rounded-2xl" />
          <div className="hidden gap-3 sm:flex">
            {[0, 1, 2, 3].map((thumb) => (
              <Bone key={thumb} className="size-20 rounded-xl" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4 lg:col-span-5">
          <Bone className="h-3 w-24 rounded-full" />
          <Bone className="h-12 w-4/5 rounded-2xl" />
          <Bone className="h-4 w-1/2 rounded-full" />
          <Bone className="h-9 w-32 rounded-full" />
          <Bone className="mt-2 h-16 w-full rounded-2xl" />
          <Bone className="mt-2 h-4 w-12 rounded-full" />
          <div className="grid grid-cols-5 gap-2">
            {[0, 1, 2, 3, 4].map((size) => (
              <Bone key={size} className="h-11 rounded-full" />
            ))}
          </div>
          <Bone className="h-4 w-14 rounded-full" />
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((length) => (
              <Bone key={length} className="h-11 rounded-full" />
            ))}
          </div>
          <Bone className="mt-2 h-[52px] w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

function TextSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 pb-16 pt-8 sm:pt-12">
      <Heading centered wide />
      <Bone className="h-12 w-full rounded-full" />
      <div className="flex flex-col gap-3">
        {[0, 1, 2, 3, 4].map((row) => (
          <Bone key={row} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="flex flex-col gap-8 pb-16 pt-10 sm:gap-10 sm:pt-14">
      <Heading />
      <div className="grid items-start gap-6 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col gap-3 lg:col-span-7">
          {[0, 1].map((line) => (
            <div key={line} className="card flex gap-4 p-4">
              <Bone className="aspect-[4/5] w-20 shrink-0 rounded-xl" />
              <div className="flex flex-1 flex-col gap-2.5 pt-1">
                <Bone className="h-5 w-2/3 rounded-full" />
                <Bone className="h-3 w-1/3 rounded-full" />
                <Bone className="mt-auto h-10 w-32 rounded-full" />
              </div>
            </div>
          ))}
        </div>
        <div className="card flex flex-col gap-4 p-5 lg:col-span-5">
          <Bone className="h-3 w-24 rounded-full" />
          <Bone className="h-4 w-full rounded-full" />
          <Bone className="h-4 w-3/4 rounded-full" />
          <Bone className="mt-2 h-[52px] w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 pb-16 pt-6 sm:pt-10">
      <Crumbs />
      <Heading />
      <div className="card flex flex-col gap-6 p-5 sm:p-8">
        <StepBar />
        <Bone className="h-8 w-56 max-w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((tile) => (
            <Bone key={tile} className="h-24 rounded-xl" />
          ))}
        </div>
        <Field />
        <Field tall />
        <Bone className="h-[52px] w-full rounded-full" />
      </div>
    </div>
  );
}

function ToolSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-7 pb-16 pt-6 sm:pt-10">
      <Crumbs />
      <Heading />
      <div className="flex flex-wrap gap-2">
        {[0, 1, 2].map((chip) => (
          <Bone key={chip} className="h-8 w-40 rounded-full" />
        ))}
      </div>
      <div className="card flex flex-col gap-6 p-5 sm:p-8">
        <StepBar />
        <Bone className="h-3 w-20 rounded-full" />
        <Bone className="h-9 w-64 max-w-full rounded-2xl" />
        <Bone className="h-4 w-full rounded-full" />
        <Bone className="aspect-[1.6] w-full max-w-sm self-center rounded-2xl" />
        <Bone className="h-12 w-full rounded-full" />
      </div>
    </div>
  );
}

function TrackSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-7 pb-16 pt-8 sm:pt-12">
      <Heading />
      <div className="card flex flex-col gap-5 p-5 sm:p-7">
        {[0, 1, 2, 3, 4].map((step) => (
          <div key={step} className="flex items-center gap-4">
            <Bone className="size-8 shrink-0 rounded-full" />
            <Bone className="h-4 w-32 rounded-full" />
          </div>
        ))}
      </div>
      <Bone className="h-36 w-full rounded-[1.25rem]" />
    </div>
  );
}

const SHAPES: Record<LoadingVariant, () => React.JSX.Element> = {
  home: HomeSkeleton,
  browse: BrowseSkeleton,
  product: ProductSkeleton,
  text: TextSkeleton,
  cart: CartSkeleton,
  form: FormSkeleton,
  tool: ToolSkeleton,
  track: TrackSkeleton,
};

/** The bag's own in-page skeleton (used while the saved bag is read). */
export function CartLoading() {
  return (
    <Container size="default">
      <div role="status" aria-busy="true" className="skeleton-in">
        <span className="sr-only">Loading your bag</span>
        <CartSkeleton />
      </div>
    </Container>
  );
}

/** Same width as each page's own container, so the skeleton lines up with it. */
const CONTAINER: Record<LoadingVariant, "default" | "wide"> = {
  home: "wide",
  browse: "wide",
  product: "wide",
  text: "default",
  cart: "default",
  form: "default",
  tool: "default",
  track: "default",
};

export interface LoadingFrameProps {
  variant?: LoadingVariant;
  identity: Pick<SiteIdentity, "name" | "tagline">;
  announcement: AnnouncementContent;
}

/** The whole loading page: static chrome plus the page-shaped skeleton. */
export function LoadingFrame({ variant = "browse", identity, announcement }: LoadingFrameProps) {
  const Shape = SHAPES[variant];
  return (
    <div className="flex min-h-screen flex-col text-foreground">
      <StaticAnnouncement announcement={announcement} />
      <StaticHeader identity={identity} />
      <main aria-busy="true" className="flex-1">
        <Container size={CONTAINER[variant]}>
          <span role="status" className="sr-only">
            Loading page
          </span>
          <div className="skeleton-in">
            <Shape />
          </div>
        </Container>
      </main>
    </div>
  );
}
