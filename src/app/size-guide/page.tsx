import React from "react";
import type { Metadata } from "next";
import { CreditCard, Lock, Timer } from "lucide-react";

import { FitFinder } from "@/components/fit/FitFinder";
import { SizeChart } from "@/components/fit/SizeChart";
import { Container } from "@/components/layout/Container";
import { Shell } from "@/components/layout/Shell";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { shapeGuideData, sizeGuideAdvice, sizeGuideHero } from "@/data/size-guide";
import { PageText } from "@/components/studio/InlineEdit";

export const metadata: Metadata = {
  title: "Find my size — Nails by Fufs",
  description:
    "Find your press-on nail size in two minutes on your own screen, using any bank card or CNIC. Or type in your measurements.",
};

const reassurances = [
  { icon: Timer, label: "About two minutes" },
  { icon: CreditCard, label: "Any bank card or CNIC" },
  { icon: Lock, label: "No camera, nothing uploaded" },
];

export default function SizeGuidePage() {
  return (
    <Shell>
      <div className="bg-background py-8 sm:py-12 lg:py-16">
        <Container size="narrow">
          <div className="flex flex-col gap-8 sm:gap-10">
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Find my size" }]} />

            <header className="flex flex-col gap-3">
              <span className="eyebrow text-accent"><PageText id="size.hero.eyebrow" label="Eyebrow">{sizeGuideHero.eyebrow}</PageText></span>
              <h1 className="font-display text-4xl font-light tracking-tight text-foreground text-balance sm:text-5xl">
                <PageText id="size.hero.title" label="Title">{sizeGuideHero.title}</PageText>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                <PageText id="size.hero.text" label="Intro">{sizeGuideHero.description}</PageText>
              </p>
              <ul className="flex flex-wrap gap-2 pt-1">
                {reassurances.map(({ icon: Icon, label }, index) => (
                  <li
                    key={label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-subtle/60 px-3 py-1.5 text-xs text-muted-foreground"
                  >
                    <Icon className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <PageText id={`size.badge.${index}`} label="Badge">{label}</PageText>
                  </li>
                ))}
              </ul>
            </header>

            <FitFinder />
          </div>
        </Container>

        {/* Reference: kept compact, below the tool. */}
        <Container size="default" className="mt-16 sm:mt-24">
          <div className="flex flex-col gap-14 sm:gap-20">
            <section aria-labelledby="size-chart-title" className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <span className="eyebrow text-accent"><PageText id="size.chart.eyebrow" label="Eyebrow">Reference</PageText></span>
                <h2 id="size-chart-title" className="font-display text-3xl font-light tracking-tight text-foreground"><PageText id="size.chart.title" label="Title">
                  Size chart
                </PageText></h2>
                <p className="text-sm text-muted-foreground"><PageText id="size.chart.text" label="Text">
                  Nail widths in millimetres across the widest part of each nail, thumb to pinky.
                </PageText></p>
              </div>
              <SizeChart />
            </section>

            <section aria-labelledby="fit-advice-title" className="flex flex-col gap-5">
              <h2 id="fit-advice-title" className="font-display text-3xl font-light tracking-tight text-foreground"><PageText id="size.advice.title" label="Title">
                Good to know
              </PageText></h2>
              <div className="grid gap-3 md:grid-cols-3">
                {sizeGuideAdvice.map((advice, index) => (
                  <div key={advice.title} className="rounded-2xl bg-surface-subtle/60 p-5">
                    <h3 className="text-sm font-medium text-foreground"><PageText id={`size.advice.${index}.title`} label="Card title">{advice.title}</PageText></h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground"><PageText id={`size.advice.${index}.text`} label="Card text">{advice.description}</PageText></p>
                  </div>
                ))}
              </div>
            </section>

            <section aria-labelledby="shape-guide-title" className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <span className="eyebrow text-accent"><PageText id="size.shapes.eyebrow" label="Eyebrow">Shapes</PageText></span>
                <h2 id="shape-guide-title" className="font-display text-3xl font-light tracking-tight text-foreground"><PageText id="size.shapes.title" label="Title">
                  Nail shapes
                </PageText></h2>
              </div>
              <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-5">
                {shapeGuideData.map((shape, index) => (
                  <li key={shape.name} className="card flex flex-col gap-1.5 p-4">
                    <h3 className="font-display text-xl font-light text-foreground"><PageText id={`size.shape.${index}.name`} label="Shape">{shape.name}</PageText></h3>
                    <p className="text-xs leading-relaxed text-muted-foreground"><PageText id={`size.shape.${index}.text`} label="Text">{shape.description}</PageText></p>
                    <p className="mt-auto pt-1 text-[11px] font-medium text-accent"><PageText id={`size.shape.${index}.best`} label="Best for">{shape.bestFor}</PageText></p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </Container>
      </div>
    </Shell>
  );
}
