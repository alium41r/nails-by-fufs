import { getSiteContent } from "@/lib/site-content";
import { LoadingFrame, type LoadingVariant } from "./LoadingShapes";

export type { LoadingVariant } from "./LoadingShapes";

/**
 * Route loading screen (used by every storefront `loading.tsx`).
 *
 * Reads the owner's announcement bar and shop name from the cached site
 * settings, so the loading chrome is identical to the page that replaces it —
 * when the announcement is switched off, the loading screen has none either,
 * and the header never jumps. The read is cached across requests and falls back
 * to the code defaults on failure, so it never holds the screen back.
 */
export async function StorefrontRouteLoading({ variant = "browse" }: { variant?: LoadingVariant }) {
  const { identity, announcement } = await getSiteContent();
  return <LoadingFrame variant={variant} identity={identity} announcement={announcement} />;
}
