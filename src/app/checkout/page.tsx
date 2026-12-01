import type { Metadata } from "next";
import { Shell } from "@/components/layout/Shell";
import { CheckoutContent } from "./checkout-content";
import { getStorefrontCatalogue } from "@/lib/catalogue-server";
import { cartCatalogue } from "@/lib/cart-view";
import { getSiteContent } from "@/lib/site-content";
import { whatsAppNumberFor } from "@/lib/site-content-schema";

export const metadata: Metadata = {
  title: "Checkout — Nails by Fufs",
  description: "Send your order request with your delivery details. Payment is arranged after Fufs confirms.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [{ products }, content] = await Promise.all([getStorefrontCatalogue(), getSiteContent()]);
  return (
    <Shell>
      <CheckoutContent catalogue={cartCatalogue(products)} whatsapp={whatsAppNumberFor(content.contact)} />
    </Shell>
  );
}
