import React from "react";
import type { Metadata } from "next";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { CustomOrderForm } from "@/components/custom/CustomOrderForm";
import { getSiteContent } from "@/lib/site-content";
import { whatsAppNumberFor } from "@/lib/site-content-schema";

export const metadata: Metadata = {
  title: "Custom nail sets — Nails by Fufs",
  description:
    "Share your nail idea and Fufs will reply with a design and a quote, then make your set by hand in Lahore.",
};

const HOW_IT_WORKS = [
  {
    title: "You share your idea",
    body: "Describe it, add a few photos and tell us your size. It takes a couple of minutes.",
  },
  {
    title: "Fufs replies with a design & quote",
    body: "She gets back to you on WhatsApp, Instagram or email to agree the details and price.",
  },
  {
    title: "Your set is made",
    body: "Once you're happy, your nails are made by hand and sent to you.",
  },
] as const;

export default async function CustomOrderPage() {
  const { contact } = await getSiteContent();
  const whatsapp = whatsAppNumberFor(contact) || null;

  const intro = (
    <>
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
        <span className="eyebrow text-accent">Made for you</span>
        <h1 className="font-display text-4xl font-light tracking-tight text-foreground text-balance sm:text-5xl">
          Request a custom set
        </h1>
        <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
          Have a design in mind? Tell Fufs about it — no payment now, and nothing is made until you&apos;ve agreed the
          design and price.
        </p>
      </div>

      <section aria-labelledby="custom-how-heading" className="mx-auto w-full max-w-4xl">
        <h2 id="custom-how-heading" className="sr-only">
          How custom sets work
        </h2>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {HOW_IT_WORKS.map((item, index) => (
            <li key={item.title} className="card-soft flex items-start gap-3 rounded-2xl p-4 sm:flex-col sm:p-5">
              <span
                className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-subtle font-display text-lg text-accent"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-sm font-medium text-foreground">{item.title}</span>
                <span className="text-sm leading-relaxed text-muted-foreground">{item.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );

  return (
    <Shell>
      <div className="bg-background py-8 sm:py-12 lg:py-16">
        <Container size="default">
          <div className="flex flex-col gap-8 sm:gap-10">
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Custom sets" }]} />
            <CustomOrderForm whatsapp={whatsapp} intro={intro} />
          </div>
        </Container>
      </div>
    </Shell>
  );
}
