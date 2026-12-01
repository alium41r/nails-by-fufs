import React from "react";

export interface NailGuideProps {
  widthMm: number;
  pxPerMm: number;
}

/**
 * Two guide lines exactly `widthMm` apart on this screen, with a nail drawn
 * between them. The lines run well above and below the nail because the
 * customer's fingertip covers the middle; it is the line ends either side of
 * the fingertip that they compare against.
 */
export function NailGuide({ widthMm, pxPerMm }: NailGuideProps) {
  const width = widthMm * pxPerMm;
  const nailHeight = width * 1.25;
  const guideHeight = Math.max(nailHeight + 120, Math.min(46 * pxPerMm, 340));
  const pad = 28;
  const total = width + pad * 2;
  const top = (guideHeight - nailHeight) / 2;
  const x0 = pad;
  const x1 = pad + width;

  // A nail seen from above: rounded free edge at the top, curved cuticle below.
  const nail = [
    `M ${x0} ${top + nailHeight * 0.32}`,
    `Q ${x0} ${top} ${x0 + width / 2} ${top}`,
    `Q ${x1} ${top} ${x1} ${top + nailHeight * 0.32}`,
    `L ${x1} ${top + nailHeight * 0.8}`,
    `Q ${x0 + width / 2} ${top + nailHeight * 1.04} ${x0} ${top + nailHeight * 0.8}`,
    "Z",
  ].join(" ");

  const mid = top + nailHeight * 0.48;

  return (
    <svg
      width={total}
      height={guideHeight}
      viewBox={`0 0 ${total} ${guideHeight}`}
      className="mx-auto block max-w-none overflow-visible"
      aria-hidden="true"
    >
      <path d={nail} className="fill-accent-subtle/70 stroke-foreground/25" strokeWidth={1.5} />
      {/* The guide lines: the nail's two sides should sit right on these. */}
      <line x1={x0} x2={x0} y1={0} y2={guideHeight} className="stroke-accent" strokeWidth={2} strokeLinecap="round" />
      <line x1={x1} x2={x1} y1={0} y2={guideHeight} className="stroke-accent" strokeWidth={2} strokeLinecap="round" />
      {/* Widest-point marker with arrows pointing at each line. */}
      <line x1={x0 + 4} x2={x1 - 4} y1={mid} y2={mid} className="stroke-foreground/40" strokeWidth={1.25} strokeDasharray="3 3" />
      <path d={`M ${x0 - 16} ${mid - 6} L ${x0 - 6} ${mid} L ${x0 - 16} ${mid + 6}`} className="fill-none stroke-accent" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M ${x1 + 16} ${mid - 6} L ${x1 + 6} ${mid} L ${x1 + 16} ${mid + 6}`} className="fill-none stroke-accent" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
