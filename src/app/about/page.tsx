import React from "react";
import type { Metadata } from "next";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { nailPhoto } from "@/lib/nail-photography";
import { aboutHero, aboutStory, aboutPhilosophy, aboutCta } from "@/data/about";
import { Droplets, Hand, Palette } from "lucide-react";
import { PageImage, PageText } from "@/components/studio/InlineEdit";

export const metadata: Metadata = {
  title: "About the Studio — Nails by Fufs",
  description:
    "Meet Fatima, the nail artist behind Nails by Fufs, who makes every press-on set by hand in Lahore.",
};

const PILLAR_ICONS = [Hand, Palette, Droplets];

export default function AboutPage() {
  return (
    <Shell>
      <div className="bg-background pb-16 pt-4 sm:pb-24 sm:pt-8">
        <Container size="wide">
          <div className="flex flex-col gap-16 sm:gap-24">
            <div className="flex flex-col gap-6 sm:gap-8">
              <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About" }]} />

              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
                <div className="order-2 flex flex-col gap-4 lg:order-1 lg:col-span-6 animate-rise">
                  <span className="eyebrow text-accent"><PageText id="about.hero.eyebrow" label="Eyebrow">{aboutHero.eyebrow}</PageText></span>
                  <h1 className="font-display text-5xl font-light leading-[1.02] tracking-tight text-foreground text-balance sm:text-6xl lg:text-7xl">
                    <PageText id="about.hero.title" label="Title">{aboutHero.title}</PageText>
                  </h1>
                  <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                    <PageText id="about.hero.text" label="Intro">{aboutHero.description}</PageText>
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <Button href="/shop" variant="primary" size="md">
                      <PageText id="about.hero.shop" label="Button">Browse the shop</PageText>
                    </Button>
                    <Button href="/custom" variant="outline" size="md">
                      <PageText id="about.hero.custom" label="Button">Request a custom set</PageText>
                    </Button>
                  </div>
                </div>

                <div className="order-1 lg:order-2 lg:col-span-6">
                  <PageImage id="about.hero.photo"
                    ratio="portrait"
                    src={nailPhoto("about")}
                    alt="A nail artist brushing polish onto a nail"
                    sizes="(max-width: 1023px) 94vw, 45vw"
                    eager
                    className="mx-auto w-full max-w-md rounded-[2rem] lg:max-w-none"
                  />
                </div>
              </div>
            </div>

            <section aria-labelledby="story-heading" className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-16">
              <div className="flex flex-col gap-2 lg:col-span-5">
                <span className="eyebrow text-accent"><PageText id="about.story.eyebrow" label="Eyebrow">{aboutStory.eyebrow}</PageText></span>
                <h2 id="story-heading" className="font-display text-3xl font-light tracking-tight text-foreground text-balance sm:text-4xl">
                  <PageText id="about.story.title" label="Title">{aboutStory.title}</PageText>
                </h2>
              </div>
              <div className="flex flex-col gap-4 text-base leading-relaxed text-muted-foreground lg:col-span-7 sm:text-lg">
                {aboutStory.paragraphs.map((paragraph, index) => (
                  <p key={index}><PageText id={`about.story.p${index}`} label="Paragraph">{paragraph}</PageText></p>
                ))}
              </div>
            </section>

            <section aria-label="Studio work" className="grid grid-cols-3 gap-2 sm:gap-5">
              <PageImage id="about.work.1" ratio="portrait" src={nailPhoto("editorial-pink")} alt="Pink nails beside a chrysanthemum" sizes="31vw" className="sm:translate-y-6" />
              <PageImage id="about.work.2" ratio="portrait" src={nailPhoto("editorial-red")} alt="Red manicure and a bracelet" sizes="31vw" />
              <PageImage id="about.work.3" ratio="portrait" src={nailPhoto("editorial-dark")} alt="Black manicure beside a green leaf" sizes="31vw" className="sm:translate-y-6" />
            </section>

            <section aria-labelledby="pillars-heading" className="flex flex-col gap-8 pt-4">
              <h2 id="pillars-heading" className="font-display text-3xl font-light tracking-tight text-foreground sm:text-4xl">
                <PageText id="about.pillars.title" label="Title">What goes into every set</PageText>
              </h2>
              <ul className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
                {aboutPhilosophy.map((point, index) => {
                  const Icon = PILLAR_ICONS[index % PILLAR_ICONS.length];
                  return (
                    <li key={point.title} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-6">
                      <span className="inline-flex size-11 items-center justify-center rounded-full bg-accent-subtle text-accent">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <h3 className="font-display text-2xl font-normal text-foreground"><PageText id={`about.pillar.${index}.title`} label="Card title">{point.title}</PageText></h3>
                      <p className="text-sm leading-relaxed text-muted-foreground"><PageText id={`about.pillar.${index}.text`} label="Card text">{point.description}</PageText></p>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="relative overflow-hidden rounded-3xl border border-border bg-surface-subtle/60 px-6 py-12 text-center sm:px-12 sm:py-16">
              <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent/15 blur-3xl" />
              <div className="relative mx-auto flex max-w-xl flex-col items-center gap-3">
                <span className="eyebrow text-accent"><PageText id="about.cta.eyebrow" label="Eyebrow">{aboutCta.eyebrow}</PageText></span>
                <h2 className="font-display text-3xl font-light tracking-tight text-foreground text-balance sm:text-5xl">
                  <PageText id="about.cta.title" label="Title">{aboutCta.title}</PageText>
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-muted-foreground"><PageText id="about.cta.text" label="Text">{aboutCta.description}</PageText></p>
                <div className="flex w-full max-w-xs flex-col items-center justify-center gap-3 pt-3 sm:max-w-none sm:flex-row">
                  <Button href={aboutCta.primaryCta.href} variant="primary" size="md" className="w-full sm:w-auto sm:px-8">
                    <PageText id="about.cta.primary" label="Button">{aboutCta.primaryCta.label}</PageText>
                  </Button>
                  <Button href={aboutCta.secondaryCta.href} variant="outline" size="md" className="w-full sm:w-auto sm:px-8">
                    <PageText id="about.cta.secondary" label="Button">{aboutCta.secondaryCta.label}</PageText>
                  </Button>
                </div>
              </div>
            </section>
          </div>
        </Container>
      </div>
    </Shell>
  );
}
