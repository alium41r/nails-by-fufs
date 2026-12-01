"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { RefreshCw } from "lucide-react";

/**
 * Storefront error boundary. It renders in place of the page (without the
 * header and footer, which may be what failed), so it carries its own way home.
 */
export default function StorefrontError({ retry }: { retry: () => void }) {
  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-background px-4 py-16">
      <div className="card flex w-full max-w-md flex-col items-center gap-4 px-6 py-10 text-center animate-rise sm:px-10">
        <Link
          href="/"
          className="font-display text-xl font-light tracking-[0.2em] text-foreground transition-colors hover:text-accent"
        >
          NAILS BY FUFS
        </Link>
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-accent-subtle text-accent">
          <RefreshCw className="size-5" aria-hidden="true" />
        </span>
        <h1 className="font-display text-3xl font-light tracking-tight text-foreground text-balance sm:text-4xl">
          This page didn&apos;t load
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Something went wrong on our side. Please try again — anything in your bag is saved on this device.
        </p>
        <div className="flex w-full flex-col gap-3 pt-2 sm:flex-row sm:justify-center">
          <Button type="button" onClick={() => retry()} variant="primary" size="md">
            Try again
          </Button>
          <Button href="/" variant="outline" size="md">
            Go home
          </Button>
        </div>
        <Link href="/contact" className="pt-1 text-sm text-accent underline-offset-4 hover:underline">
          Still stuck? Contact the studio
        </Link>
      </div>
    </main>
  );
}
