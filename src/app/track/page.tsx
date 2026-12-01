import type { Metadata } from "next";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { FindRequestForm } from "@/components/track/FindRequestForm";
import { MyRequestsList } from "@/components/track/MyRequestsList";

export const metadata: Metadata = {
  title: "Track your order — Nails by Fufs",
  description: "See where your order, custom set request or appointment is up to.",
  robots: { index: false, follow: false },
};

export default function TrackPage() {
  return (
    <Shell>
      <div className="bg-background py-10 sm:py-16">
        <Container size="narrow">
          <div className="flex animate-rise flex-col gap-10">
            <header className="flex flex-col gap-2">
              <span className="eyebrow text-accent">Track</span>
              <h1 className="font-display text-4xl font-light tracking-tight text-balance text-foreground sm:text-5xl">
                Where&apos;s my order?
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Check your order, custom set request or appointment at any time — no account needed.
              </p>
            </header>

            <section aria-labelledby="track-device-heading" className="flex flex-col gap-4">
              <h2 id="track-device-heading" className="font-display text-2xl font-light text-foreground">
                Your requests on this device
              </h2>
              <MyRequestsList />
            </section>

            <section aria-labelledby="track-find-heading" className="card flex flex-col gap-5 p-5 sm:p-8">
              <div className="flex flex-col gap-1">
                <h2 id="track-find-heading" className="font-display text-2xl font-light text-foreground">
                  Find an order
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  On another phone? Enter your reference and the phone number or email you used.
                </p>
              </div>
              <FindRequestForm />
            </section>
          </div>
        </Container>
      </div>
    </Shell>
  );
}
