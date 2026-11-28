import type { Metadata } from "next";

import { requireAdmin } from "@/lib/admin/auth";
import { getPrisma } from "@/lib/prisma/db";
import { AdminPageHeader } from "@/components/admin/ui/primitives";
import { CatalogueCreateProduct } from "@/components/admin/catalogue/CatalogueCreate";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New product — Studio Control Center",
  robots: { index: false, follow: false },
};

export default async function NewProductPage() {
  await requireAdmin("/admin/products/new");

  const collections = await getPrisma().collections.findMany({
    where: { archived_at: null },
    orderBy: [{ display_order: { sort: "asc", nulls: "last" } }, { title: "asc" }],
    select: { id: true, title: true },
  });

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <AdminPageHeader
        back={{ href: "/admin/catalogue", label: "Back to products" }}
        title="Add a product"
        description="Start with a name. You can add photos, details, and a price after creating the draft."
      />
      <CatalogueCreateProduct collections={collections} />
    </div>
  );
}
