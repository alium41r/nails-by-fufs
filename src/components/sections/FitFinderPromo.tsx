import React from "react";
import { Check } from "lucide-react";

import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";

const POINTS = [
  "Uses any bank card or CNIC to calibrate your screen",
  "Measure each nail by laying your finger on the screen",
  "Your size is remembered and picked for you on every set",
];

/** Five nail outlines on a millimetre ruler — a quiet picture of the tool. */
function NailRuler() {
  const nails = [
    { w: 46, h: 66 },
    { w: 34, h: 58 },
    { w: 37, h: 62 },
    { w: 34, h: 58 },
    { w: 28, h: 50 },
  ];
  let x = 18;
  return (
    <svg viewBox="0 0 300 180" className="h-auto w-full" role="img" aria-label="Five nail outlines measured against a ruler">
      <defs>
        <linearGradient id="nail-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.15" />
        </linearGradient>
      </defs>
      {nails.map((nail, index) => {
        const cx = x + nail.w / 2;
        const top = 104 - nail.h;
        x += nail.w + 14;
        return (
          <g key={index}>
            <path
              d={`M ${cx - nail.w / 2} 104 L ${cx - nail.w / 2} ${top + nail.w / 2} A ${nail.w / 2} ${nail.w / 2} 0 0 1 ${cx + nail.w / 2} ${top + nail.w / 2} L ${cx + nail.w / 2} 104 Z`}
              fill="url(#nail-fill)"
              stroke="var(--accent)"
              strokeWidth="1.5"
            />
            <line x1={cx - nail.w / 2} x2={cx + nail.w / 2} y1="116" y2="116" stroke="var(--foreground)" strokeOpacity="0.5" strokeWidth="1" />
            <line x1={cx - nail.w / 2} x2={cx - nail.w / 2} y1="112" y2="120" stroke="var(--foreground)" strokeOpacity="0.5" />
            <line x1={cx + nail.w / 2} x2={cx + nail.w / 2} y1="112" y2="120" stroke="var(--foreground)" strokeOpacity="0.5" />
          </g>
        );
      })}
      <rect x="8" y="138" width="284" height="30" rx="6" fill="var(--surface-subtle)" stroke="var(--border)" />
      {Array.from({ length: 57 }, (_, i) => (
        <line
          key={i}
          x1={12 + i * 5}
          x2={12 + i * 5}
          y1="138"
          y2={i % 5 === 0 ? 152 : 145}
          stroke="var(--muted-foreground)"
          strokeOpacity={i % 5 === 0 ? 0.9 : 0.5}
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}

/** The homepage band that sends people to the Fit Finder before they buy. */
export function FitFinderPromo() {
  return (
    <section aria-labelledby="fit-promo-heading" className="py-14 sm:py-20">
      <Container size="wide">
        <div className="card relative grid grid-cols-1 items-center gap-10 overflow-hidden p-6 sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-14">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent/10 blur-3xl" />
          <div className="flex flex-col gap-5">
            <span className="eyebrow text-accent">New · Fit Finder</span>
            <h2 id="fit-promo-heading" className="font-display text-4xl font-light leading-[1.05] tracking-tight text-foreground text-balance sm:text-5xl">
              Find your perfect fit in <em className="text-accent">two minutes.</em>
            </h2>
            <p className="max-w-md text-base leading-relaxed text-muted-foreground">
              No tape, no guessing. Measure your nails right on your phone and we&apos;ll tell you your size.
            </p>
            <ul className="flex flex-col gap-2.5 text-sm text-foreground">
              {POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent-subtle text-accent">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Button href="/size-guide" variant="accent" size="lg" className="w-full sm:w-auto">
                Find my size
              </Button>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <NailRuler />
          </div>
        </div>
      </Container>
    </section>
  );
}
