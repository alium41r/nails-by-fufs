import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[75vh] max-w-lg flex-col items-start justify-center gap-5 px-6">
      <p className="eyebrow text-accent">Nails by Fufs</p>
      <h1 className="font-display text-4xl">Page not found</h1>
      <p className="text-muted-foreground">This link may be out of date. Browse the shop to see the sets currently available.</p>
      <div className="flex flex-wrap gap-3">
        <Button href="/shop">Browse sets</Button>
        <Button href="/contact" variant="outline">Contact the studio</Button>
      </div>
    </main>
  );
}
