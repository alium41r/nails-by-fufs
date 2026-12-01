import type { Metadata } from "next";

import { requireAdmin } from "@/lib/admin/auth";
import { getPrisma } from "@/lib/prisma/db";
import { AdminPageHeader } from "@/components/admin/ui/primitives";
import { NewSetForm } from "@/components/admin/products/NewSetForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Add a set — Studio Control Center",
  robots: { index: false, follow: false },
};

export default async function NewProductPage() {
  await requireAdmin("/admin/products/new");

  const collections = await getPrisma().collections.findMany({
    where: { archived_at: null },
    orderBy: [{ display_order: { sort: "asc", nulls: "last" } }, { title: "asc" }],
    select: { id: true, title: true, is_active: true },
  });

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <AdminPageHeader
        back={{ href: "/admin/catalogue", label: "← Products" }}
        title="Add a set"
        description="A few photos, a name and a price is all it takes. You can add more details later."
      />
      <NewSetForm
        collections={collections.map((entry) => ({ id: entry.id, title: entry.title, isActive: entry.is_active }))}
      />
    </div>
  );
}
