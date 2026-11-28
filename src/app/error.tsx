"use client";

import { Button } from "@/components/ui/Button";

export default function StorefrontError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto flex min-h-[75vh] max-w-lg flex-col items-start justify-center gap-5 px-6">
      <p className="eyebrow text-accent">Nails by Fufs</p>
      <h1 className="font-display text-4xl">This page couldn’t load</h1>
      <p className="text-muted-foreground">Try again in a moment. Any sets in your bag are saved on this device.</p>
      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={retry}>Try again</Button>
        <Button href="/" variant="outline">Home</Button>
      </div>
    </main>
  );
}
