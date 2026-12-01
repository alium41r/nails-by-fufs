/**
 * Storefront navigation — one definition for the header, the mobile menu and the
 * footer.
 *
 * Navigation used to be three separate owner-editable documents that nothing in
 * the admin could actually open. A shop this size has one sensible menu, so it
 * lives here: four primary journeys, then help.
 */

export interface NavLink {
  label: string;
  href: string;
  /** One short line used by the mobile menu. */
  hint?: string;
}

/** The header bar on desktop. Kept to four so it never wraps. */
export const PRIMARY_NAV: NavLink[] = [
  { label: "Shop", href: "/shop", hint: "Ready-to-wear press-on sets" },
  { label: "Custom", href: "/custom", hint: "A set designed just for you" },
  { label: "Book", href: "/book-appointment", hint: "Get your set applied in studio" },
  { label: "Find my size", href: "/size-guide", hint: "Measure in two minutes" },
];

/** The mobile menu adds the things people look for once they have ordered. */
export const MOBILE_NAV: NavLink[] = [
  ...PRIMARY_NAV,
  { label: "Track my order", href: "/track", hint: "See where your order is" },
];

export const HELP_NAV: NavLink[] = [
  { label: "Help & FAQ", href: "/faq" },
  { label: "How it works", href: "/how-it-works" },
  { label: "About Fufs", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const FOOTER_NAV: { title: string; items: NavLink[] }[] = [
  {
    title: "Shop",
    items: [
      { label: "All sets", href: "/shop" },
      { label: "Collections", href: "/collections" },
      { label: "Custom set", href: "/custom" },
    ],
  },
  {
    title: "Services",
    items: [
      { label: "Book an appointment", href: "/book-appointment" },
      { label: "Find my size", href: "/size-guide" },
      { label: "Track my order", href: "/track" },
    ],
  },
  { title: "Help", items: HELP_NAV },
  {
    title: "Policies",
    items: [
      { label: "Shipping", href: "/shipping-policy" },
      { label: "Returns & refunds", href: "/returns-refunds" },
      { label: "Privacy", href: "/privacy-policy" },
      { label: "Terms", href: "/terms" },
    ],
  },
];

/** True when `pathname` is inside the section `href` points at. */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/shop") {
    return pathname === "/shop" || pathname.startsWith("/product/") || pathname.startsWith("/collections");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
