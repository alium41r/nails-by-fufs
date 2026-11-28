import { DEFAULT_ANNOUNCEMENT, DEFAULT_IDENTITY, DEFAULT_MAIN_NAV } from "@/lib/site-content-schema";
import { Container } from "./Container";

type Variant = "browse" | "cart" | "form";

function Skeleton({ className }: { className: string }) {
  return <div aria-hidden="true" className={`rounded-sm bg-surface-subtle border border-border/60 motion-safe:animate-pulse ${className}`} />;
}

function PageSkeleton({ variant }: { variant: Variant }) {
  return (
    <div className="flex flex-col gap-8 py-10 sm:gap-10 sm:py-16">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-10 w-56 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {variant === "browse" ? (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => <Skeleton key={item} className="aspect-[4/5] w-full" />)}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-14 sm:col-span-2" />
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
            <Skeleton className="h-24 sm:col-span-2" />
          </div>
          <Skeleton className="h-24 lg:h-full" />
        </div>
      )}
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
      <div className="flex h-8 sm:h-9 items-center justify-center bg-surface-subtle border-b border-border px-2 text-center text-[10px] sm:text-[11px] uppercase tracking-wider" aria-hidden="true">
        {DEFAULT_ANNOUNCEMENT.text}
      </div>
      <header className="relative bg-surface border-b border-border" aria-hidden="true">
        <div className="absolute inset-x-0 top-0 h-0.5 bg-accent" />
        <Container size="wide">
          <div className="relative flex h-16 sm:h-20 items-center justify-center">
            <div className="hidden absolute left-0 xl:flex items-center gap-5">
              {DEFAULT_MAIN_NAV.slice(0, 3).map((item) => <span key={item.key} className="text-xs uppercase tracking-wider">{item.label}</span>)}
            </div>
            <span className="font-display font-light text-xl sm:text-2xl lg:text-3xl tracking-[0.2em]">{DEFAULT_IDENTITY.name.toUpperCase()}</span>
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
