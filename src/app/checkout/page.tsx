import type { Metadata } from "next";
import { Shell } from "@/components/layout/Shell";
import { CheckoutContent } from "./checkout-content";
import { getStorefrontCatalogue } from "@/lib/catalogue-server";
import { cartCatalogue } from "@/lib/cart-view";
import { getSiteBasics } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Checkout — Nails by Fufs",
  description: "Send an order request with your contact and delivery details.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const [{ products }, { contact }] = await Promise.all([getStorefrontCatalogue(), getSiteBasics()]);
  return (
    <Shell>
      <CheckoutContent catalogue={cartCatalogue(products)} country={contact.country} />
    </Shell>
  );
}
