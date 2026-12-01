import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";

import { CollectionLifecyclePanel } from "@/components/admin/CatalogueLifecyclePanels";
import { EditCollectionForm } from "@/components/admin/products/EditCollectionForm";
import { requireAdmin } from "@/lib/admin/auth";
import { getPrisma } from "@/lib/prisma/db";
import { isUuid } from "@/lib/admin/paths";
import { readCollectionVersion } from "@/lib/admin/version-token";
import { publicImageUrl } from "@/lib/catalogue";
import { collectionReferencePhoto } from "@/lib/nail-photography";
import { AdminPageHeader, StatusPill } from "@/components/admin/ui/primitives";
import { adminButtonClass } from "@/components/admin/ui/controls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Collection — Studio Control Center",
  robots: { index: false, follow: false },
};

/**
 * Edit a collection: cover, name, short line, description and two switches,
 * the sets inside it, and archive/delete folded away at the bottom.
 */
export default async function AdminCollectionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("/admin/catalogue");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const prisma = getPrisma();
  const collection = await prisma.collections.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      title: true,
      subtitle: true,
      description: true,
      tag: true,
      is_active: true,
      featured: true,
      cover_image_path: true,
      archived_at: true,
    },
  });
  if (!collection) notFound();

  const [products, otherCollections, version] = await Promise.all([
    prisma.products.findMany({
      where: { collection_id: collection.id },
      orderBy: [{ display_order: { sort: "asc", nulls: "last" } }, { name: "asc" }],
      select: { id: true, name: true, is_active: true, archived_at: true },
    }),
    prisma.collections.findMany({
      where: { id: { not: collection.id }, archived_at: null },
      orderBy: [{ display_order: { sort: "asc", nulls: "last" } }, { title: "asc" }],
      select: { id: true, title: true },
    }),
    readCollectionVersion(collection.id),
  ]);
  if (!version) notFound();

  const archived = collection.archived_at !== null;
  const live = collection.is_active && !archived;
  const status = archived
    ? { label: "Archived", tone: "neutral" as const, reason: "Put away. Customers can’t see it or its sets." }
    : collection.is_active
      ? { label: "Live", tone: "positive" as const, reason: "Showing in the shop." }
      : { label: "Hidden", tone: "neutral" as const, reason: "Not shown in the shop — and neither are the sets inside it." };

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <AdminPageHeader
        back={{ href: "/admin/catalogue?tab=collections", label: "← Collections" }}
        title={collection.title}
        actions={
          live ? (
            <Link href={`/collections/${collection.slug}`} target="_blank" rel="noreferrer" className={adminButtonClass()}>
              <ExternalLink className="size-4" aria-hidden="true" />
              View in shop
            </Link>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4">
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">{status.reason}</p>
      </div>

      <EditCollectionForm
        archived={archived}
        collection={{
          id: collection.id,
          version,
          title: collection.title,
          subtitle: collection.subtitle,
          description: collection.description,
          tag: collection.tag,
          isActive: collection.is_active,
          featured: collection.featured,
          coverUrl: publicImageUrl(collection.cover_image_path),
          hasCover: Boolean(collection.cover_image_path),
          sampleCoverUrl: collectionReferencePhoto(collection.slug)?.url ?? null,
        }}
      />

      <section className="flex flex-col gap-3" aria-labelledby="collection-sets">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="collection-sets" className="text-base font-semibold text-foreground">
            Sets in this collection
          </h2>
          {products.length > 0 && (
            <Link
              href={`/admin/catalogue?collection=${collection.id}`}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              See them in Products
            </Link>
          )}
        </div>
        {products.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            No sets yet. Choose this collection when you add or edit a set.
          </p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {products.map((product) => (
              <li key={product.id}>
                <Link
                  href={`/admin/products/${product.id}`}
                  className="flex min-h-12 items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-surface-subtle/60"
                >
                  <span className="min-w-0 truncate text-sm font-medium text-foreground">{product.name}</span>
                  <StatusPill tone={product.archived_at ? "neutral" : product.is_active ? "positive" : "neutral"}>
                    {product.archived_at ? "Archived" : product.is_active ? "Shown" : "Hidden"}
                  </StatusPill>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <CollectionLifecyclePanel
        collectionId={collection.id}
        collectionTitle={collection.title}
        archived={archived}
        productCount={products.length}
        otherCollections={otherCollections}
      />
    </div>
  );
}
