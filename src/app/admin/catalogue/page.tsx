import Link from "next/link";
import { Plus } from "lucide-react";

import { requireAdmin } from "@/lib/admin/auth";
import { getPrisma } from "@/lib/prisma/db";
import { formatPrice, isPriced } from "@/lib/currency";
import { publicImageUrl } from "@/lib/catalogue";
import { collectionReferencePhoto, productReferencePhoto } from "@/lib/nail-photography";
import { AdminPageHeader, AdminSegmentedNav } from "@/components/admin/ui/primitives";
import { adminButtonClass } from "@/components/admin/ui/controls";
import { ProductsGrid, type SetRow } from "@/components/admin/products/ProductsGrid";
import { CollectionsGrid, type CollectionRow } from "@/components/admin/products/CollectionsGrid";
import {
  isSetFilter,
  matchesSetFilter,
  setStatus,
  type SetFilter,
} from "@/components/admin/products/set-options";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Products — Studio Control Center",
  robots: { index: false, follow: false },
};

type Tab = "products" | "collections";

/**
 * Products & collections.
 *
 * One visual grid of sets — photo, name, price and a single state — with five
 * filter chips and a search box. Everything else (details, photos, archive)
 * lives on the set's own screen, so this page only answers "what do I have, and
 * what needs me?".
 *
 * Older links (`?tab=media&missing=…`, `?filter=published|draft`) still land on
 * the closest new view rather than an empty page.
 */
export default async function AdminCataloguePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; filter?: string; collection?: string }>;
}) {
  await requireAdmin("/admin/catalogue");
  const params = await searchParams;

  const tab: Tab = params.tab === "collections" ? "collections" : "products";
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const legacyFilter: Record<string, SetFilter> = { published: "live", draft: "hidden" };
  const filter: SetFilter =
    params.tab === "media"
      ? "attention"
      : isSetFilter(params.filter)
        ? params.filter
        : (legacyFilter[params.filter ?? ""] ?? "all");
  const collectionFilter = typeof params.collection === "string" ? params.collection : "";

  const prisma = getPrisma();
  const [collections, products, imageRows] = await Promise.all([
    prisma.collections.findMany({
      orderBy: [{ display_order: { sort: "asc", nulls: "last" } }, { title: "asc" }],
      select: {
        id: true,
        title: true,
        slug: true,
        subtitle: true,
        is_active: true,
        featured: true,
        cover_image_path: true,
        archived_at: true,
        _count: { select: { products: { where: { archived_at: null } } } },
      },
    }),
    prisma.products.findMany({
      orderBy: [{ display_order: { sort: "asc", nulls: "last" } }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        price_minor: true,
        is_active: true,
        featured: true,
        archived_at: true,
        collection_id: true,
        collections: { select: { title: true, is_active: true, archived_at: true } },
      },
    }),
    prisma.product_images.findMany({
      orderBy: [{ is_primary: "desc" }, { sort_order: "asc" }, { id: "asc" }],
      select: { product_id: true, storage_path: true },
    }),
  ]);

  const firstImage = new Map<string, string>();
  for (const row of imageRows) {
    if (!firstImage.has(row.product_id)) firstImage.set(row.product_id, row.storage_path);
  }

  const rows: SetRow[] = products.map((product) => {
    const photo = firstImage.get(product.id);
    const reference = productReferencePhoto(product.slug);
    const collectionVisible = Boolean(
      product.collections && product.collections.is_active && product.collections.archived_at === null,
    );
    const status = setStatus({
      archived: product.archived_at !== null,
      isActive: product.is_active,
      hasPhoto: Boolean(photo),
      priced: isPriced(product.price_minor),
      collectionVisible,
    });
    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      featured: product.featured,
      collectionId: product.collection_id,
      collectionTitle: product.collections?.title ?? null,
      priceLabel: isPriced(product.price_minor) ? formatPrice(product.price_minor) : "No price yet",
      priced: isPriced(product.price_minor),
      imageUrl: (photo ? publicImageUrl(photo) : null) ?? reference?.url ?? null,
      isSamplePhoto: !photo && Boolean(reference),
      status,
    };
  });

  const counts = Object.fromEntries(
    (["all", "live", "hidden", "attention", "archived"] as const).map((value) => [
      value,
      rows.filter((row) => matchesSetFilter(row.status, value)).length,
    ]),
  ) as Record<SetFilter, number>;

  const needle = query.toLowerCase();
  const visibleRows = rows.filter(
    (row) =>
      matchesSetFilter(row.status, filter) &&
      (needle === "" ||
        row.name.toLowerCase().includes(needle) ||
        (row.collectionTitle ?? "").toLowerCase().includes(needle)) &&
      (collectionFilter === "" ||
        (collectionFilter === "none" ? row.collectionId === null : row.collectionId === collectionFilter)),
  );

  const collectionRows: CollectionRow[] = collections.map((collection) => {
    const reference = collectionReferencePhoto(collection.slug);
    return {
      id: collection.id,
      title: collection.title,
      slug: collection.slug,
      subtitle: collection.subtitle,
      isActive: collection.is_active,
      featured: collection.featured,
      archived: collection.archived_at !== null,
      coverUrl: publicImageUrl(collection.cover_image_path) ?? reference?.url ?? null,
      productCount: collection._count.products,
    };
  });

  const collectionName =
    collectionFilter === "none"
      ? "No collection"
      : (collections.find((entry) => entry.id === collectionFilter)?.title ?? null);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Products"
        description="Your sets and the collections they live in. Tap a set to change its photos, price or details."
        actions={
          tab === "products" ? (
            <Link href="/admin/products/new" className={adminButtonClass("primary")}>
              <Plus className="size-4" aria-hidden="true" />
              Add a set
            </Link>
          ) : null
        }
      />

      <AdminSegmentedNav
        items={[
          { label: "Sets", href: "/admin/catalogue", active: tab === "products", count: counts.all },
          {
            label: "Collections",
            href: "/admin/catalogue?tab=collections",
            active: tab === "collections",
            count: collectionRows.filter((row) => !row.archived).length,
          },
        ]}
      />

      {tab === "products" ? (
        <ProductsGrid
          key={`${filter}|${query}|${collectionFilter}`}
          rows={visibleRows}
          counts={counts}
          filter={filter}
          query={query}
          collection={collectionFilter ? { id: collectionFilter, title: collectionName ?? "This collection" } : null}
          canReorder={filter === "all" && query === "" && collectionFilter === ""}
        />
      ) : (
        <CollectionsGrid rows={collectionRows} />
      )}
    </div>
  );
}
