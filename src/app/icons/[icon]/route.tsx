import { notFound } from "next/navigation";

import { renderAppIcon, type AppIconVariant } from "@/lib/app-icon";

/**
 * Generated home-screen icons, e.g. `/icons/shop-192.png`,
 * `/icons/studio-maskable-512.png`, `/icons/shop-apple.png`.
 * Built once at deploy time (static params) and served as plain PNGs.
 */
const ICONS: Record<string, { variant: AppIconVariant; size: number; maskable?: boolean; rounded?: boolean }> = {
  "shop-192.png": { variant: "shop", size: 192 },
  "shop-512.png": { variant: "shop", size: 512 },
  "shop-maskable-512.png": { variant: "shop", size: 512, maskable: true },
  "shop-apple.png": { variant: "shop", size: 180 },
  "studio-192.png": { variant: "studio", size: 192 },
  "studio-512.png": { variant: "studio", size: 512 },
  "studio-maskable-512.png": { variant: "studio", size: 512, maskable: true },
  "studio-apple.png": { variant: "studio", size: 180 },
  "favicon-32.png": { variant: "shop", size: 32, rounded: true },
};

export const dynamic = "force-static";

export function generateStaticParams() {
  return Object.keys(ICONS).map((icon) => ({ icon }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ icon: string }> }) {
  const { icon } = await params;
  const spec = ICONS[icon];
  if (!spec) notFound();
  return renderAppIcon(spec);
}
