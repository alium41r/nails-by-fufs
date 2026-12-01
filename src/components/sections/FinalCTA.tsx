import React from "react";

import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import { StudioContent } from "@/components/studio/StudioContent";
import type { FinalCtaContent } from "@/lib/site-content-schema";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import { whatsAppLink } from "@/lib/whatsapp";

/** The closing call-to-action band. Copy and both destinations are owner-managed. */
export function FinalCTA({ content, whatsapp }: { content: FinalCtaContent; whatsapp?: string }) {
  const chat = whatsapp ? whatsAppLink(whatsapp, "Hi Fufs! I have a question about press-ons.") : null;
  return (
    <section
      className="py-14 sm:py-20 lg:pb-28 text-center"
      aria-labelledby="final-cta-heading"
    >
      <Container size="wide">
        <div className="card relative mx-auto flex flex-col items-center gap-6 overflow-hidden px-6 py-14 sm:px-12 sm:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-48 w-[36rem] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/15 blur-3xl" />
          <StudioContent
            target={{ key: "home.finalCta", field: "eyebrow", label: "Eyebrow" }}
            className="eyebrow text-accent"
          >
            {content.eyebrow}
          </StudioContent>

          <h2
            id="final-cta-heading"
            className="max-w-2xl font-display font-light text-4xl sm:text-5xl lg:text-6xl text-foreground tracking-tight leading-[1.05] text-balance"
          >
            <StudioContent target={{ key: "home.finalCta", field: "title", label: "Title" }}>
              {content.title}
            </StudioContent>
          </h2>

          <StudioContent
            as="div"
            target={{ key: "home.finalCta", field: "description", label: "Description" }}
            className="text-sm sm:text-base text-muted-foreground max-w-md leading-relaxed font-sans -mt-1"
          >
            {content.description}
          </StudioContent>

          <div className="flex flex-col sm:flex-row items-stretch justify-center gap-3 pt-3 w-full max-w-xs sm:max-w-none">
            <StudioContent
              as="div"
              target={{ key: "home.finalCta", field: "primaryCta", label: "Primary CTA" }}
            >
              <Button
                href={content.primaryCta.href}
                variant="accent"
                size="lg"
                className="w-full sm:w-auto"
              >
                {content.primaryCta.label}
              </Button>
            </StudioContent>

            <StudioContent
              as="div"
              target={{ key: "home.finalCta", field: "secondaryCta", label: "Secondary CTA" }}
            >
              <Button
                href={content.secondaryCta.href}
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
              >
                {content.secondaryCta.label}
              </Button>
            </StudioContent>
          </div>

          {chat && (
            <a
              href={chat}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-accent"
            >
              <WhatsAppIcon className="size-4 text-accent" />
              Or ask Fufs anything on WhatsApp
            </a>
          )}
        </div>
      </Container>
    </section>
  );
}
