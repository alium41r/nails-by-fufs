import { Shell } from "@/components/layout/Shell";
import { CartContent } from "./cart-content";
import { getStorefrontCatalogue } from "@/lib/catalogue-server";
import { cartCatalogue } from "@/lib/cart-view";

export default async function CartPage() {
  const { products } = await getStorefrontCatalogue();
  return (
    <Shell>
      <CartContent catalogue={cartCatalogue(products)} />
    </Shell>
  );
}
