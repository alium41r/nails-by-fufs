"use client";

import React from "react";

import { fingerLabels, standardSizesData } from "@/data/size-guide";
import { SIZE_LABELS } from "@/lib/fit-profile";
import { useFitProfile } from "@/lib/use-fit-profile";
import { cn } from "@/lib/utils";

/** The standard size chart, with the customer's saved size highlighted. */
export function SizeChart() {
  const { profile } = useFitProfile();
  const yours = profile && profile.recommended !== "custom" ? SIZE_LABELS[profile.recommended] : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">Nail widths for each size in millimetres, thumb to pinky</caption>
        <thead className="bg-surface-subtle/60 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-3 font-medium sm:px-4">Size</th>
            <th scope="col" className="hidden px-3 py-3 font-medium md:table-cell">Fit</th>
            {fingerLabels.map((finger) => (
              <th key={finger} scope="col" className="px-1 py-3 text-center font-medium sm:px-3">
                <span className="sm:hidden">{finger.slice(0, 3)}</span>
                <span className="hidden sm:inline">{finger}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle">
          {standardSizesData.map((row) => {
            const isYours = row.size === yours;
            return (
              <tr key={row.size} className={cn(isYours && "bg-accent-subtle/60")}>
                <th scope="row" className="px-3 py-3 sm:px-4">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={cn("font-semibold", isYours ? "text-accent" : "text-foreground")}>{row.size}</span>
                    {isYours && (
                      <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-accent-foreground">
                        Yours
                      </span>
                    )}
                  </span>
                </th>
                <td className="hidden px-3 py-3 text-muted-foreground md:table-cell">{row.description}</td>
                {row.measurements.map((mm, index) => (
                  <td key={fingerLabels[index]} className="px-1 py-3 text-center font-mono text-foreground sm:px-3">
                    {mm}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
