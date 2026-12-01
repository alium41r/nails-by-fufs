import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";

import { requireAdmin } from "@/lib/admin/auth";
import { getPrisma } from "@/lib/prisma/db";
import { isUuid } from "@/lib/admin/paths";
import { readProductVersion } from "@/lib/admin/version-token";
import { publicImageUrl } from "@/lib/catalogue";
import { isPriced } from "@/lib/currency";
import { productReferencePhoto } from "@/lib/nail-photography";
import { AdminPageHeader, StatusPill } from "@/components/admin/ui/primitives";
import { adminButtonClass } from "@/components/admin/ui/controls";
import { ProductLifecyclePanel } from "@/components/admin/CatalogueLifecyclePanels";
import { EditSetForm } from "@/components/admin/products/EditSetForm";
import { PhotoManager } from "@/components/admin/products/PhotoManager";
import { setStatus } from "@/components/admin/products/set-options";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit set — Studio Control Center",
  robots: { index: false, follow: false },
};

/**
 * Edit a set: status at the top, photos, then one form with one Save button,
 * and the archive/delete controls folded away at the bottom.
 */
export default async function AdminProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ added?: string; photos_failed?: string }>;
}) {
  await requireAdmin("/admin/catalogue");
  const { id } = await params;
  const query = await searchParams;
  if (!isUuid(id)) notFound();

  const prisma = getPrisma();
  const product = await prisma.products.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      descriptor: true,
      description: true,
      shape: true,
      default_length: true,
      finish: true,
      tag: true,
      included: true,
      is_active: true,
      featured: true,
      price_minor: true,
      collection_id: true,
      archived_at: true,
      collections: { select: { is_active: true, archived_at: true } },
    },
  });
  if (!product) notFound();

  const [images, collections, version] = await Promise.all([
    prisma.product_images.findMany({
      where: { product_id: product.id },
      orderBy: [{ is_primary: "desc" }, { sort_order: "asc" }, { id: "asc" }],
      select: { id: true, storage_path: true },
    }),
    prisma.collections.findMany({
      where: { OR: [{ archived_at: null }, ...(product.collection_id ? [{ id: product.collection_id }] : [])] },
      orderBy: [{ display_order: { sort: "asc", nulls: "last" } }, { title: "asc" }],
      select: { id: true, title: true, is_active: true, archived_at: true },
    }),
    readProductVersion(product.id),
  ]);
  if (!version) notFound();

  const collectionVisible = Boolean(
    product.collections && product.collections.is_active && product.collections.archived_at === null,
  );
  const status = setStatus({
    archived: product.archived_at !== null,
    isActive: product.is_active,
    hasPhoto: images.length > 0,
    priced: isPriced(product.price_minor),
    collectionVisible,
  });
  const inShop = status.state !== "archived" && product.is_active && collectionVisible;
  const reference = productReferencePhoto(product.slug);
  const photosFailed = Number.parseInt(query.photos_failed ?? "", 10);

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <AdminPageHeader
        back={{ href: "/admin/catalogue", label: "← Products" }}
        title={product.name}
        actions={
          inShop ? (
            <Link href={`/product/${product.slug}`} target="_blank" rel="noreferrer" className={adminButtonClass()}>
              <ExternalLink className="size-4" aria-hidden="true" />
              View in shop
            </Link>
          ) : null
        }
      />

      {(query.added === "live" || query.added === "hidden") && (
        <p role="status" className="rounded-2xl bg-success-subtle p-4 text-sm text-success">
          {query.added === "live" ? "Your set is added and showing in the shop." : "Your set is added. It’s hidden until you switch on “Show in shop”."}
          {photosFailed > 0 && (
            <span className="mt-1 block text-danger">
              {photosFailed} photo{photosFailed === 1 ? "" : "s"} didn’t upload — add {photosFailed === 1 ? "it" : "them"} again below.
            </span>
          )}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4">
        <StatusPill tone={status.tone}>{status.label}</StatusPill>
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">{status.reason}</p>
      </div>

      <PhotoManager
        productId={product.id}
        productName={product.name}
        photos={images.map((image) => ({ id: image.id, url: publicImageUrl(image.storage_path) }))}
        samplePhotoUrl={reference?.url ?? null}
      />

      <EditSetForm
        set={{
          id: product.id,
          version,
          name: product.name,
          descriptor: product.descriptor,
          description: product.description,
          priceMinor: product.price_minor,
          collectionId: product.collection_id,
          shape: product.shape,
          defaultLength: product.default_length,
          finish: product.finish,
          tag: product.tag,
          included: product.included,
          isActive: product.is_active,
          featured: product.featured,
        }}
        collections={collections.map((entry) => ({
          id: entry.id,
          title: entry.title,
          isActive: entry.is_active,
          archived: entry.archived_at !== null,
        }))}
        archived={product.archived_at !== null}
      />

      <ProductLifecyclePanel
        productId={product.id}
        productName={product.name}
        archived={product.archived_at !== null}
      />
    </div>
  );
}
