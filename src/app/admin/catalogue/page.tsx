import Link from "next/link";

import { requireAdmin } from "@/lib/admin/auth";
import { getPrisma } from "@/lib/prisma/db";
import { formatPrice, isPriced } from "@/lib/currency";
import { AdminPageHeader, AdminSegmentedNav } from "@/components/admin/ui/primitives";
import { adminButtonClass } from "@/components/admin/ui/controls";
import { CatalogueProducts } from "@/components/admin/catalogue/CatalogueProducts";
import { CatalogueCollections } from "@/components/admin/catalogue/CatalogueCollections";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catalogue — Studio Control Center",
  robots: { index: false, follow: false },
};

export type CatalogueTab = "products" | "collections" | "media";
export type CatalogueFilter = "all" | "published" | "draft" | "attention" | "archived";
export type CatalogueSort = "order" | "name" | "price" | "updated";
export type CatalogueMissing = "all" | "photo" | "price" | "visibility";

const TABS: CatalogueTab[] = ["products", "collections", "media"];
const FILTERS: CatalogueFilter[] = ["all", "published", "draft", "attention", "archived"];
const SORTS: CatalogueSort[] = ["order", "name", "price", "updated"];
const MISSING: CatalogueMissing[] = ["all", "photo", "price", "visibility"];

function oneOf<T extends string>(values: T[], value: string | undefined, fallback: T): T {
  return values.includes(value as T) ? (value as T) : fallback;
}

export interface CatalogueProductRow {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  featured: boolean;
  displayOrder: number | null;
  archived: boolean;
  collectionId: string | null;
  collectionTitle: string | null;
  priceMinor: number | null;
  priceLabel: string;
  imagePath: string | null;
  imageCount: number;
  updatedAt: string;
  issues: string[];
}

export interface CatalogueCollectionRow {
  id: string;
  title: string;
  slug: string;
  isActive: boolean;
  featured: boolean;
  displayOrder: number | null;
  coverPath: string | null;
  archived: boolean;
  productCount: number;
}

export default async function AdminCataloguePage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    q?: string;
    filter?: string;
    sort?: string;
    collection?: string;
    /** Only used by the media tab. */
    missing?: string;
  }>;
}) {
  await requireAdmin("/admin/catalogue");
  const params = await searchParams;

  const tab = oneOf(TABS, params.tab, "products");
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const filter = oneOf(FILTERS, params.filter, "all");
  const sort = oneOf(SORTS, params.sort, "order");
  const collectionFilter = typeof params.collection === "string" ? params.collection : "";
  const missingFilter = oneOf(MISSING, params.missing, "all");

  const prisma = getPrisma();

  const [collections, products, imageRows] = await Promise.all([
    prisma.collections.findMany({
      orderBy: [{ display_order: { sort: "asc", nulls: "last" } }, { title: "asc" }],
      select: {
        id: true,
        title: true,
        slug: true,
        is_active: true,
        featured: true,
        display_order: true,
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
        display_order: true,
        archived_at: true,
        collection_id: true,
        updated_at: true,
        collections: { select: { title: true, is_active: true, archived_at: true } },
      },
    }),
    prisma.product_images.findMany({
      orderBy: [{ is_primary: "desc" }, { sort_order: "asc" }, { id: "asc" }],
      select: { product_id: true, storage_path: true },
    }),
  ]);

  const imagesByProduct = new Map<string, { count: number; first: string }>();
  for (const row of imageRows) {
    const existing = imagesByProduct.get(row.product_id);
    if (existing) existing.count += 1;
    else imagesByProduct.set(row.product_id, { count: 1, first: row.storage_path });
  }

  const productRows: CatalogueProductRow[] = products.map((product) => {
    const images = imagesByProduct.get(product.id);
    const priced = isPriced(product.price_minor);
    const archived = product.archived_at !== null;
    const hiddenCollection = product.collections
      ? !product.collections.is_active || product.collections.archived_at !== null
      : false;

    const issues: string[] = [];
    if (!archived) {
      if (!priced) issues.push("No price");
      if (!images || images.count === 0) issues.push("No photo");
      if (product.is_active && (hiddenCollection || !product.collection_id)) issues.push("Collection hidden");
    }

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      isActive: product.is_active,
      featured: product.featured,
      displayOrder: product.display_order,
      archived,
      collectionId: product.collection_id,
      collectionTitle: product.collections?.title ?? null,
      priceMinor: product.price_minor,
      priceLabel: priced ? formatPrice(product.price_minor) : "Price on request",
      imagePath: images?.first ?? null,
      imageCount: images?.count ?? 0,
      updatedAt: product.updated_at.toISOString(),
      issues,
    };
  });

  const collectionRows: CatalogueCollectionRow[] = collections.map((collection) => ({
    id: collection.id,
    title: collection.title,
    slug: collection.slug,
    isActive: collection.is_active,
    featured: collection.featured,
    displayOrder: collection.display_order,
    coverPath: collection.cover_image_path,
    archived: collection.archived_at !== null,
    productCount: collection._count.products,
  }));

  const needle = query.toLowerCase();
  const matchesQuery = (row: { name: string; slug: string }) =>
    needle.length === 0 ||
    row.name.toLowerCase().includes(needle) ||
    row.slug.toLowerCase().includes(needle);

  const matchesFilter = (row: CatalogueProductRow) => {
    switch (filter) {
      case "published":
        return !row.archived && row.isActive;
      case "draft":
        return !row.archived && !row.isActive;
      case "attention":
        return !row.archived && row.issues.length > 0;
      case "archived":
        return row.archived;
      default:
        // "all" is the working catalogue; archived rows have their own view.
        return !row.archived;
    }
  };

  const filtered = productRows.filter(
    (row) =>
      matchesQuery(row) &&
      (tab === "media" ? !row.archived && (filter !== "published" || row.isActive) : matchesFilter(row)) &&
      (collectionFilter === "" ||
        (collectionFilter === "none"
          ? row.collectionId === null
          : row.collectionId === collectionFilter)),
  );

  const sorted = [...filtered].sort((a, b) => {
    switch (sort) {
      case "name":
        return a.name.localeCompare(b.name);
      case "price":
        return (a.priceMinor ?? Infinity) - (b.priceMinor ?? Infinity) || a.name.localeCompare(b.name);
      case "updated":
        return b.updatedAt.localeCompare(a.updatedAt);
      default:
        return (
          (a.displayOrder ?? Number.MAX_SAFE_INTEGER) -
            (b.displayOrder ?? Number.MAX_SAFE_INTEGER) || a.name.localeCompare(b.name)
        );
    }
  });

  const visible = productRows.filter((row) => !row.archived);
  const counts = {
    all: visible.length,
    published: visible.filter((row) => row.isActive).length,
    draft: visible.filter((row) => !row.isActive).length,
    attention: visible.filter((row) => row.issues.length > 0).length,
    archived: productRows.filter((row) => row.archived).length,
  };

  const missingIssue = { photo: "No photo", price: "No price", visibility: "Collection hidden" } as const;
  const issuesToShow = sorted.filter((row) => row.issues.length > 0
    && (missingFilter === "all" || row.issues.includes(missingIssue[missingFilter]))
    && (filter !== "published" || missingFilter === "all" || missingFilter === "visibility" || !row.issues.includes("Collection hidden")));
  const base = "/admin/catalogue";
  const tabHref = (next: CatalogueTab) => {
    const search = new URLSearchParams();
    if (next !== "products") search.set("tab", next);
    const qs = search.toString();
    return qs ? `${base}?${qs}` : base;
  };

  const activeCollections = collectionRows.filter((row) => !row.archived);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Products & collections"
        description="Manage your sets, prices, photos, and what’s live in the shop."
        count={`${counts.all} product${counts.all === 1 ? "" : "s"} · ${collectionRows.length} collection${collectionRows.length === 1 ? "" : "s"}${
          counts.attention > 0 ? ` · ${counts.attention} need attention` : ""
        }`}
        actions={tab !== "collections" && (
          <Link href="/admin/products/new" className={adminButtonClass("primary")}>Add product</Link>
        )}
      />

      <AdminSegmentedNav
        items={[
          { label: "Products", href: tabHref("products"), active: tab === "products", count: counts.all },
          {
            label: "Collections",
            href: tabHref("collections"),
            active: tab === "collections",
            count: collectionRows.length,
          },
          { label: "Product checks", href: tabHref("media"), active: tab === "media", count: counts.attention },
        ]}
      />

      {tab === "products" && (
        <CatalogueProducts
          key={JSON.stringify({ query, filter, sort, collectionFilter })}
          products={sorted}
          counts={counts}
          query={query}
          filter={filter}
          sort={sort}
          collection={collectionFilter}
          collections={activeCollections.map((row) => ({ id: row.id, title: row.title }))}
        />
      )}

      {tab === "collections" && (
        <CatalogueCollections
          collections={collectionRows}
          query={query}
          key={query}
        />
      )}

      {tab === "media" && (
        <CatalogueProducts
          key={JSON.stringify({ query, filter, sort, collectionFilter, missingFilter })}
          products={issuesToShow}
          counts={counts}
          query={query}
          filter={filter === "published" ? "published" : "all"}
          sort={sort}
          collection={collectionFilter}
          collections={activeCollections.map((row) => ({ id: row.id, title: row.title }))}
          missing={missingFilter}
          attentionOnly
        />
      )}
    </div>
  );
}
