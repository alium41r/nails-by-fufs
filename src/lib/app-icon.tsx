import { ImageResponse } from "next/og";

/**
 * Home-screen icons, drawn in code so there are no image files to keep in sync.
 *
 * The mark is an almond nail silhouette with a soft shine and a small sparkle —
 * recognisable at 48 px and needs no font. The shop app is rose on espresso;
 * the studio app is the reverse, so the two sit apart on a phone.
 *
 * `maskable` icons keep the mark inside the central safe zone (Android crops
 * them into circles, squircles or teardrops); `rounded` adds the corner radius
 * for places that show the image as-is.
 */
export type AppIconVariant = "shop" | "studio";

const PALETTE = {
  shop: { bg: "#171214", glow: "#3A1A26", nail: "#E8829C", nailDeep: "#C25A78", shine: "#FFE3EA", sparkle: "#F6EFEA" },
  studio: { bg: "#E8829C", glow: "#F2A3B8", nail: "#22141B", nailDeep: "#3B1F2C", shine: "#6B3A4C", sparkle: "#22141B" },
} as const;

export function renderAppIcon({
  size,
  variant,
  maskable = false,
  rounded = false,
}: {
  size: number;
  variant: AppIconVariant;
  maskable?: boolean;
  rounded?: boolean;
}) {
  const c = PALETTE[variant];
  // The nail occupies less of the canvas for maskable icons (safe zone = 80%).
  const scale = maskable ? 0.56 : 0.7;
  const nailWidth = size * scale * 0.5;
  const nailHeight = size * scale * 0.86;

  return new ImageResponse(
    (
      <div
        style={{
          width: size,
          height: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: `radial-gradient(circle at 70% 18%, ${c.glow} 0%, ${c.bg} 62%)`,
          borderRadius: rounded ? size * 0.22 : 0,
        }}
      >
        <svg width={nailWidth * 1.7} height={nailHeight} viewBox="0 0 170 172">
          <defs>
            <linearGradient id="nail" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.nail} />
              <stop offset="100%" stopColor={c.nailDeep} />
            </linearGradient>
          </defs>
          {/* Almond nail: pointed-oval tip, gently flared base. */}
          <path d="M85 6 C 120 30, 135 70, 133 112 C 131 146, 112 166, 85 166 C 58 166, 39 146, 37 112 C 35 70, 50 30, 85 6 Z" fill="url(#nail)" />
          {/* Half-moon at the base, as on a real nail */}
          <path d="M52 140 C 66 126, 104 126, 118 140 C 112 156, 100 164, 85 164 C 70 164, 58 156, 52 140 Z" fill={c.shine} opacity="0.35" />
          {/* Shine */}
          <path d="M66 52 C 72 38, 80 28, 86 22 C 78 40, 72 62, 70 92 C 68 110, 60 104, 60 90 C 60 76, 62 62, 66 52 Z" fill={c.shine} opacity="0.55" />
          {/* Sparkle */}
          <path d="M146 26 L 150 40 L 164 44 L 150 48 L 146 62 L 142 48 L 128 44 L 142 40 Z" fill={c.sparkle} opacity="0.9" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
