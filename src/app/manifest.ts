import type { MetadataRoute } from "next";

/**
 * The shop as an installable app ("Add to Home Screen" on iPhone, "Install
 * app" on Android / Samsung Internet). The studio dashboard has its own app —
 * see `src/app/studio-app.webmanifest/route.ts`.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Nails by Fufs",
    short_name: "Nails by Fufs",
    description: "Handmade press-on nails from Lahore — shop sets, find your size, book and track your orders.",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#171214",
    theme_color: "#171214",
    categories: ["shopping", "beauty", "lifestyle"],
    icons: [
      { src: "/icons/shop-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/shop-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/shop-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Shop sets", url: "/shop", icons: [{ src: "/icons/shop-192.png", sizes: "192x192" }] },
      { name: "Find my size", url: "/size-guide", icons: [{ src: "/icons/shop-192.png", sizes: "192x192" }] },
      { name: "Book an appointment", url: "/book-appointment", icons: [{ src: "/icons/shop-192.png", sizes: "192x192" }] },
      { name: "Track my order", url: "/track", icons: [{ src: "/icons/shop-192.png", sizes: "192x192" }] },
    ],
  };
}
