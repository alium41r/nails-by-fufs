import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { nailPhoto } from "@/lib/nail-photography";
import {
  howItWorksHero,
  processStepsData,
  careNotesData,
  howItWorksCta,
  type StepIcon,
} from "@/data/how-it-works";
import { ArrowRight, Gift, MessageCircle, Ruler, ShoppingBag } from "lucide-react";
import { PageImage, PageText } from "@/components/studio/InlineEdit";

export const metadata: Metadata = {
  title: "How It Works — Nails by Fufs",
  description:
    "How ordering handmade press-on nails from Nails by Fufs works, plus simple tips for applying, removing and reusing your set.",
};

const STEP_ICONS: Record<StepIcon, React.ComponentType<{ className?: string }>> = {
  browse: ShoppingBag,
  size: Ruler,
  message: MessageCircle,
  gift: Gift,
};

export default function HowItWorksPage() {
  return (
    <Shell>
      <div className="bg-background pb-16 pt-4 sm:pb-24 sm:pt-8">
        <Container size="wide">
          <div className="flex flex-col gap-16 sm:gap-24">
            <div className="flex flex-col gap-6 sm:gap-8">
              <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "How it works" }]} />

              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="flex flex-col gap-3 lg:col-span-5 animate-rise">
                  <span className="eyebrow text-accent"><PageText id="how.hero.eyebrow" label="Eyebrow">{howItWorksHero.eyebrow}</PageText></span>
                  <h1 className="font-display text-4xl font-light tracking-tight text-foreground text-balance sm:text-5xl lg:text-6xl">
                    <PageText id="how.hero.title" label="Title">{howItWorksHero.title}</PageText>
                  </h1>
                  <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                    <PageText id="how.hero.text" label="Intro">{howItWorksHero.description}</PageText>
                  </p>
                </div>
                <div className="lg:col-span-7">
                  <PageImage id="how.hero.photo"
                    ratio="classic"
                    src={nailPhoto("lookbook")}
                    alt="Manicured hands resting beside dried flowers"
                    sizes="(max-width: 1023px) 94vw, 56vw"
                    eager
                    className="w-full rounded-3xl"
                  />
                </div>
              </div>
            </div>

            <section aria-labelledby="steps-heading" className="flex flex-col gap-8">
              <h2 id="steps-heading" className="font-display text-3xl font-light tracking-tight text-foreground sm:text-4xl"><PageText id="how.steps.title" label="Title">
                Four simple steps
              </PageText></h2>
              <ol className="relative grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
                {/* A quiet thread joining the steps on wide screens */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-11 hidden h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent lg:block"
                />
                {processStepsData.map((step, index) => {
                  const Icon = STEP_ICONS[step.icon];
                  return (
                    <li
                      key={step.number}
                      className="relative flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 sm:p-6"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="relative inline-flex size-12 items-center justify-center rounded-full bg-accent-subtle text-accent ring-4 ring-background">
                          <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <span className="font-display text-3xl font-light text-muted-foreground/50" aria-hidden="true">
                          {step.number}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col gap-2">
                        <h3 className="font-display text-2xl font-normal text-foreground">
                          <span className="sr-only">Step {Number(step.number)}: </span>
                          <PageText id={`how.step.${index}.title`} label="Step title">{step.title}</PageText>
                        </h3>
                        <p className="text-sm leading-relaxed text-muted-foreground"><PageText id={`how.step.${index}.text`} label="Step text">{step.description}</PageText></p>
                      </div>
                      <Link
                        href={step.link.href}
                        className="group/step inline-flex min-h-11 items-center gap-1.5 self-start rounded-full text-sm text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <PageText id={`how.step.${index}.link`} label="Link">{step.link.label}</PageText>
                        <ArrowRight className="size-4 transition-transform group-hover/step:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>

            <section
              aria-labelledby="care-heading"
              className="grid grid-cols-1 gap-8 rounded-3xl border border-border bg-surface-subtle/60 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12"
            >
              <div className="flex flex-col gap-2 lg:col-span-4">
                <span className="eyebrow text-accent"><PageText id="how.care.eyebrow" label="Eyebrow">At home</PageText></span>
                <h2 id="care-heading" className="font-display text-3xl font-light tracking-tight text-foreground text-balance sm:text-4xl"><PageText id="how.care.title" label="Title">
                  Tips for the best wear
                </PageText></h2>
                <p className="text-sm leading-relaxed text-muted-foreground"><PageText id="how.care.text" label="Text">
                  Every set comes with a prep kit, tabs and glue.
                </PageText></p>
              </div>
              <ol className="grid grid-cols-1 gap-6 sm:grid-cols-3 lg:col-span-8">
                {careNotesData.map((note, index) => (
                  <li key={note.title} className="flex flex-col gap-2">
                    <span className="text-xs font-medium text-accent" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h3 className="text-base font-medium text-foreground"><PageText id={`how.care.${index}.title`} label="Tip title">{note.title}</PageText></h3>
                    <p className="text-sm leading-relaxed text-muted-foreground"><PageText id={`how.care.${index}.text`} label="Tip text">{note.description}</PageText></p>
                  </li>
                ))}
              </ol>
            </section>

            <section className="mx-auto flex max-w-xl flex-col items-center gap-3 text-center">
              <span className="eyebrow text-accent"><PageText id="how.cta.eyebrow" label="Eyebrow">{howItWorksCta.eyebrow}</PageText></span>
              <h2 className="font-display text-3xl font-light tracking-tight text-foreground text-balance sm:text-5xl">
                <PageText id="how.cta.title" label="Title">{howItWorksCta.title}</PageText>
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground"><PageText id="how.cta.text" label="Text">{howItWorksCta.description}</PageText></p>
              <div className="flex w-full max-w-xs flex-col items-center justify-center gap-3 pt-3 sm:max-w-none sm:flex-row">
                <Button href={howItWorksCta.primaryCta.href} variant="primary" size="md" className="w-full sm:w-auto sm:px-8">
                  <PageText id="how.cta.primary" label="Button">{howItWorksCta.primaryCta.label}</PageText>
                </Button>
                <Button href={howItWorksCta.secondaryCta.href} variant="outline" size="md" className="w-full sm:w-auto sm:px-8">
                  <PageText id="how.cta.secondary" label="Button">{howItWorksCta.secondaryCta.label}</PageText>
                </Button>
              </div>
            </section>
          </div>
        </Container>
      </div>
    </Shell>
  );
}
