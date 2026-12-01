import React from "react";

import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import { ImagePlaceholder } from "@/components/media/ImagePlaceholder";
import { StudioContent } from "@/components/studio/StudioContent";
import { StudioImageControl } from "@/components/studio/StudioImageSlot";
import { studioImageGroupClass } from "@/lib/studio/image-slot-class";
import { siteAssetUrl } from "@/lib/site-content";
import { nailPhoto } from "@/lib/nail-photography";
import type { CustomFeatureContent } from "@/lib/site-content-schema";

/** The bespoke-commission band. Copy and imagery are both owner-managed. */
export async function CustomFeature({ content }: { content: CustomFeatureContent }) {
  const studioGroup = await studioImageGroupClass();
  const imageUrl = siteAssetUrl(content.imagePath);
  return (
    <section
      className="py-14 sm:py-20 lg:py-24"
      aria-labelledby="custom-feature-heading"
    >
      <Container size="wide">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-12 lg:gap-16 items-center">
          {/* Copy Column (Left on Desktop, Below Visual on Mobile) */}
          <div className="lg:col-span-5 flex flex-col justify-center order-2 lg:order-1">
            <div className="flex flex-col gap-5 max-w-md">
              <StudioContent
                target={{ key: "home.customFeature", field: "eyebrow", label: "Eyebrow" }}
                className="eyebrow text-accent"
              >
                {content.eyebrow}
              </StudioContent>

              <h2
                id="custom-feature-heading"
                className="font-display font-light text-4xl sm:text-5xl lg:text-6xl text-foreground tracking-tight leading-[1.05] text-balance"
              >
                <StudioContent
                  target={{ key: "home.customFeature", field: "title", label: "Title" }}
                >
                  {content.title}
                </StudioContent>
              </h2>

              <StudioContent
                as="div"
                target={{ key: "home.customFeature", field: "description", label: "Description" }}
                className="text-base text-muted-foreground leading-relaxed font-sans"
              >
                {content.description}
              </StudioContent>

              <div className="pt-2 sm:pt-4">
                <StudioContent
                  as="div"
                  target={{ key: "home.customFeature", field: "cta", label: "Call to action" }}
                >
                  <Button href={content.cta.href} variant="primary" size="lg" className="w-full sm:w-auto">
                    {content.cta.label}
                  </Button>
                </StudioContent>
              </div>
            </div>
          </div>

          {/* Bespoke Visual Showcase (Right on Desktop, Top on Mobile) */}
          <div className="lg:col-span-7 order-1 lg:order-2">
            <div className={`relative w-full overflow-hidden ${studioGroup}`}>
              <ImagePlaceholder
                ratio={content.imageRatio}
                src={imageUrl ?? nailPhoto("custom")}
                alt={imageUrl ? content.imageAlt : "Hands choosing nail colours from a swatch fan"}
                sizes="(max-width: 1023px) 94vw, 55vw"
                interactive
                className="w-full max-h-[520px] rounded-[1.75rem] shadow-lift"
              />
              <StudioImageControl contentKey="home.customFeature" label="bespoke image" />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
