import React from "react";
import Link from "next/link";
import { CalendarHeart, PackageSearch, Ruler } from "lucide-react";

import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import { ImagePlaceholder } from "@/components/media/ImagePlaceholder";
import { StudioContent } from "@/components/studio/StudioContent";
import { StudioImageControl } from "@/components/studio/StudioImageSlot";
import { studioImageGroupClass } from "@/lib/studio/image-slot-class";
import { siteAssetUrl } from "@/lib/site-content";
import type { HeroContent } from "@/lib/site-content-schema";
import { nailPhoto } from "@/lib/nail-photography";

/**
 * The homepage hero.
 *
 * Every string here is owner-managed and comes from the `home.hero` content
 * document; only the layout, typography and the structure of the two calls to
 * action remain in code. `headline` and `headlineAccent` are still two fields
 * because the accent is rendered in italic serif inside the same `<h1>`, and the
 * literal space between them is what produces "Press-ons, made personal." — it
 * is preserved exactly.
 */
const QUICK_LINKS = [
  { href: "/size-guide", label: "Find my size", icon: Ruler },
  { href: "/book-appointment", label: "Book in studio", icon: CalendarHeart },
  { href: "/track", label: "Track an order", icon: PackageSearch },
];

export async function Hero({ content }: { content: HeroContent }) {
  const studioGroup = await studioImageGroupClass();
  const imageUrl = siteAssetUrl(content.imagePath);
  return (
    <section
      className="relative overflow-hidden pt-6 pb-14 sm:pt-10 sm:pb-20 lg:pt-14 lg:pb-24"
      aria-label="Introduction"
    >
      <Container size="wide">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10 lg:gap-14 xl:gap-20 items-center">
          {/* Editorial Headline & Story Column */}
          <div className="md:col-span-6 flex flex-col justify-center">
            <div className="flex flex-col gap-5 max-w-xl animate-rise">
              {/* Eyebrow */}
              <div>
                <StudioContent
                  target={{ key: "home.hero", field: "eyebrow", label: "Hero eyebrow" }}
                  className="eyebrow inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-subtle/60 px-3 py-1.5 text-accent tracking-[0.2em]"
                >
                  {content.eyebrow}
                </StudioContent>
              </div>

              {/* Editorial Display Headline */}
              <h1 className="font-display font-light text-[2.75rem] sm:text-6xl lg:text-[4.25rem] xl:text-7xl text-foreground tracking-tight leading-[1.02] text-balance">
                <StudioContent
                  target={{ key: "home.hero", field: "headline", label: "Headline" }}
                >
                  {content.headline}
                </StudioContent>{" "}
                <StudioContent
                  target={{ key: "home.hero", field: "headlineAccent", label: "Accent" }}
                  className="italic font-normal text-accent block sm:inline"
                >
                  {content.headlineAccent}
                </StudioContent>
              </h1>

              {/* Sub-headline description */}
              <StudioContent
                as="div"
                target={{ key: "home.hero", field: "description", label: "Hero description" }}
                className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-md font-sans"
              >
                {content.description}
              </StudioContent>

              {/* Call-to-Actions */}
              <div className="grid grid-cols-1 gap-3 pt-3 sm:flex sm:flex-wrap sm:items-stretch sm:pt-5">
                <StudioContent
                  as="div"
                  target={{ key: "home.hero", field: "primaryCta", label: "Primary CTA" }}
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
                  target={{ key: "home.hero", field: "secondaryCta", label: "Secondary CTA" }}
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
              <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-4 text-sm text-muted-foreground" aria-label="Quick links">
                {QUICK_LINKS.map(({ href, label, icon: Icon }) => (
                  <li key={href}>
                    <Link href={href} className="inline-flex min-h-11 items-center gap-2 hover:text-accent">
                      <Icon className="size-4 text-accent" aria-hidden="true" />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Dominant 4:5 Editorial Photography Column */}
          <div className="md:col-span-6">
            <div className={`relative mx-auto w-full max-w-md md:max-w-none ${studioGroup}`}>
              <div aria-hidden="true" className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-accent/10 blur-3xl" />
              <ImagePlaceholder
                ratio={content.imageRatio}
                src={imageUrl ?? nailPhoto("hero")}
                alt={imageUrl ? content.imageAlt : "Close-up of a French manicure against pale fabric"}
                eager
                sizes="(max-width: 767px) min(92vw, 448px), 46vw"
                className="w-full rounded-[1.75rem] shadow-lift"
              />
              <StudioImageControl contentKey="home.hero" label="hero image" />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
