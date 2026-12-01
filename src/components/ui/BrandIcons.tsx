import React from "react";

/**
 * Simple outline glyphs for the two platforms the studio lives on. lucide-react
 * no longer ships brand marks, so these are drawn here to match its 24px,
 * 2px-stroke style.
 */

type IconProps = React.SVGProps<SVGSVGElement>;

export function InstagramIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function WhatsAppIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M3.5 20.5l1.3-4.1A8.5 8.5 0 1 1 8 19.4z" />
      <path d="M9 9.2c0 3 2.8 5.8 5.8 5.8l1.1-1.3-1.8-.9-.9.8c-1-.4-2.2-1.6-2.6-2.6l.8-.9-.9-1.8z" />
    </svg>
  );
}
