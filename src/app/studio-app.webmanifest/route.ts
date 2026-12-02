/**
 * "Fufs Studio" — the dashboard as its own home-screen app, opening straight to
 * Today. Linked only from the dashboard's pages (see src/app/admin/layout.tsx),
 * so customers are never offered it. Installing it grants nothing: the
 * dashboard still asks for sign-in and checks the allowlist as always.
 */
export const dynamic = "force-static";

export function GET() {
  const manifest = {
    id: "/admin",
    name: "Fufs Studio",
    short_name: "Fufs Studio",
    description: "Orders, custom requests, bookings and products for Nails by Fufs.",
    start_url: "/admin?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FBFAFA",
    theme_color: "#E8829C",
    icons: [
      { src: "/icons/studio-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/studio-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/studio-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Today", url: "/admin" },
      { name: "Orders", url: "/admin/orders" },
      { name: "Bookings", url: "/admin/appointments" },
      { name: "Add a set", url: "/admin/products/new" },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8" },
  });
}
