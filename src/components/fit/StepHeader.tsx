"use client";

import React, { useEffect, useRef } from "react";

export interface StepHeaderProps {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  /** Move focus here when the step appears (not on first page load). */
  focusOnMount?: boolean;
}

export function StepHeader({ eyebrow, title, children, focusOnMount = false }: StepHeaderProps) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusOnMount) ref.current?.focus({ preventScroll: true });
  }, [focusOnMount]);

  return (
    <div className="flex flex-col gap-2">
      <span className="eyebrow text-accent">{eyebrow}</span>
      <h2
        ref={ref}
        tabIndex={-1}
        className="font-display text-3xl font-light tracking-tight text-foreground text-balance outline-none sm:text-4xl"
      >
        {title}
      </h2>
      {children && <div className="text-sm leading-relaxed text-muted-foreground sm:text-base">{children}</div>}
    </div>
  );
}
