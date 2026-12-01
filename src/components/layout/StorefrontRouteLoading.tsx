import { DEFAULT_ANNOUNCEMENT, DEFAULT_IDENTITY } from "@/lib/site-content-schema";
import { Container } from "./Container";

/**
 * Route loading skeletons.
 *
 * Kept deliberately light: they paint the instant a link is clicked (the router
 * prefetches down to the nearest `loading.js`), and they cannot await any read,
 * so they use code defaults for the chrome. Shapes mirror the real pages — the
 * same rounded cards, pill chips and 2/3/4-column grid — so the swap is calm.
 */
type Variant = "browse" | "product" | "text" | "cart" | "form";

function Skeleton({ className }: { className: string }) {
  return <div aria-hidden="true" className={`bg-surface-subtle motion-safe:animate-pulse ${className}`} />;
}

function Heading({ centered = false }: { centered?: boolean }) {
  return (
    <div className={`flex flex-col gap-3 ${centered ? "items-center" : ""}`}>
      <Skeleton className="h-3 w-20 rounded-full" />
      <Skeleton className="h-11 w-72 max-w-full rounded-2xl sm:h-14" />
      <Skeleton className="h-4 w-80 max-w-full rounded-full" />
    </div>
  );
}

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
        <div key={item} className={`flex-col gap-3 ${item > 6 ? "hidden lg:flex" : item > 4 ? "hidden md:flex" : "flex"}`}>
          <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
          <Skeleton className="h-5 w-3/4 rounded-full" />
          <Skeleton className="h-3 w-1/2 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function PageSkeleton({ variant }: { variant: Variant }) {
  if (variant === "product") {
    return (
      <div className="flex flex-col gap-6 pb-16 pt-4 sm:pt-8">
        <Skeleton className="h-3 w-32 rounded-full" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-14">
          <Skeleton className="aspect-[4/5] w-full rounded-2xl lg:col-span-7" />
          <div className="flex flex-col gap-4 lg:col-span-5">
            <Skeleton className="h-3 w-24 rounded-full" />
            <Skeleton className="h-12 w-4/5 rounded-2xl" />
            <Skeleton className="h-4 w-1/2 rounded-full" />
            <Skeleton className="h-8 w-28 rounded-full" />
            <Skeleton className="mt-4 h-20 w-full rounded-2xl" />
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-11 rounded-full" />)}
            </div>
            <Skeleton className="h-13 w-full rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === "text") {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-8 pb-16 pt-8 sm:pt-12">
        <Heading centered />
        <Skeleton className="h-14 w-full rounded-full" />
        {[1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-16 w-full rounded-2xl" />)}
      </div>
    );
  }

  if (variant === "browse") {
    return (
      <div className="flex flex-col gap-8 pb-16 pt-8 sm:pt-12">
        <Heading />
        <div className="flex gap-2 overflow-hidden">
          {[1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-11 w-24 shrink-0 rounded-full" />)}
        </div>
        <ProductGridSkeleton />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 pb-16 pt-8 sm:gap-10 sm:pt-12">
      <Heading />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-14 rounded-xl sm:col-span-2" />
          <Skeleton className="h-14 rounded-xl" />
          <Skeleton className="h-14 rounded-xl" />
          <Skeleton className="h-28 rounded-xl sm:col-span-2" />
        </div>
        <Skeleton className="h-40 rounded-2xl lg:h-full" />
      </div>
    </div>
  );
}

export function CartLoading() {
  return (
    <Container size="wide">
      <div role="status" aria-busy="true">
        <span className="sr-only">Loading your bag</span>
        <PageSkeleton variant="cart" />
      </div>
    </Container>
  );
}

export function StorefrontRouteLoading({ variant = "browse" }: { variant?: Variant }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {DEFAULT_ANNOUNCEMENT.enabled && DEFAULT_ANNOUNCEMENT.text && (
        <div
          className="flex h-8 items-center justify-center bg-accent px-2 text-center text-[10px] font-medium uppercase tracking-[0.16em] text-accent-foreground sm:h-9 sm:text-[11px]"
          aria-hidden="true"
        >
          {DEFAULT_ANNOUNCEMENT.text}
        </div>
      )}
      <header className="bg-background" aria-hidden="true">
        <Container size="wide">
          <div className="flex h-16 items-center justify-center sm:h-[4.5rem]">
            <span className="whitespace-nowrap font-display text-[clamp(1.05rem,5.2vw,1.35rem)] font-light tracking-[0.2em] sm:text-2xl sm:tracking-[0.22em] lg:text-[1.75rem]">
              {DEFAULT_IDENTITY.name.toUpperCase()}
            </span>
          </div>
        </Container>
      </header>
      <main aria-busy="true">
        <Container size="wide">
          <span role="status" className="sr-only">Loading page</span>
          <PageSkeleton variant={variant} />
        </Container>
      </main>
    </div>
  );
}
