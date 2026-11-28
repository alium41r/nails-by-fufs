import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { AdminSubmit } from "@/components/admin/AdminSubmit";

import {
  deleteProductImageAction,
  moveProductImageAction,
  setPrimaryProductImageAction,
  updateProductAction,
  updateProductImageAltAction,
  updateProductPriceAction,
  updateProductVisibilityAction,
} from "@/app/admin/actions";
import { ProductImageUploader } from "@/components/admin/ProductImageUploader";
import { ProductLifecyclePanel } from "@/components/admin/CatalogueLifecyclePanels";
import { requireAdmin } from "@/lib/admin/auth";
import { getPrisma } from "@/lib/prisma/db";
import { isUuid } from "@/lib/admin/paths";
import { publicImageUrl } from "@/lib/catalogue";
import { productReferencePhoto } from "@/lib/nail-photography";
import {
  STORE_CURRENCY,
  isPriced,
  minorToMajor,
} from "@/lib/currency";
import {
  AdminPageHeader,
  AdminSection,
  StatusPill,
} from "@/components/admin/ui/primitives";
import {
  adminButtonClass,
  CheckboxField,
  Field,
  Select,
  TextArea,
  TextInput,
} from "@/components/admin/ui/controls";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Product — Studio Control Center",
  robots: { index: false, follow: false },
};

export default async function AdminProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin("/admin/catalogue");
  const { id } = await params;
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
      display_order: true,
      is_active: true,
      featured: true,
      price_minor: true,
      currency: true,
      collection_id: true,
      archived_at: true,
      collections: { select: { id: true, title: true, is_active: true, archived_at: true } },
    },
  });

  if (!product) notFound();

  // Ordered separately: the partial unique index makes products -> product_images
  // a 1:1 relation in Prisma, so the gallery is queried directly.
  const [images, collections] = await Promise.all([
    prisma.product_images.findMany({
      where: { product_id: product.id },
      orderBy: [{ is_primary: "desc" }, { sort_order: "asc" }, { id: "asc" }],
      select: { id: true, storage_path: true, alt_text: true, sort_order: true, is_primary: true },
    }),
    prisma.collections.findMany({
      where: { OR: [{ archived_at: null }, ...(product.collection_id ? [{ id: product.collection_id }] : [])] },
      orderBy: [{ display_order: { sort: "asc", nulls: "last" } }, { title: "asc" }],
      select: { id: true, title: true },
    }),
  ]);

  const priced = isPriced(product.price_minor);
  const reference = productReferencePhoto(product.slug);
  const hiddenCollection = product.collections
    ? !product.collections.is_active || product.collections.archived_at !== null
    : true;

  /*
   * One line that says what this product's actual situation is. The owner should
   * not have to infer "can I sell this?" from a set of independent badges.
   */
  const issues: string[] = [];
  if (product.archived_at === null) {
    if (!priced) issues.push("no price");
    if (images.length === 0) issues.push(reference ? "reference photo in use" : "no photo");
    if (hiddenCollection) issues.push(product.collection_id ? "collection hidden" : "no collection");
  }

  const status = product.archived_at
    ? { label: "Archived", tone: "neutral" as const }
    : !product.is_active
      ? { label: "Draft", tone: "neutral" as const }
      : hiddenCollection
        ? { label: "Hidden", tone: "attention" as const }
        : { label: "Live", tone: "positive" as const };

  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <AdminPageHeader
        back={{ href: "/admin/catalogue", label: "Products & collections" }}
        title={product.name}
        count={product.collections?.title ?? "No collection"}
        actions={
          <>
            <Link href={`/product/${product.slug}?studio=1`} className={adminButtonClass()}>
              <Sparkles className="size-4" aria-hidden="true" />
              Edit on storefront
            </Link>
            {product.is_active && !product.archived_at && !hiddenCollection && (
              <Link href={`/product/${product.slug}`} target="_blank" rel="noreferrer" className={adminButtonClass("ghost")}>
                View product
              </Link>
            )}
          </>
        }
      />

      <div className="grid gap-4 rounded-xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone={status.tone}>{status.label}</StatusPill>
          {issues.length > 0 && <p className="text-sm text-muted-foreground">{issues.join(" · ")}</p>}
        </div>
        <nav aria-label="Product sections" className="flex flex-wrap gap-2">
          {[["photos", "Photos"], ["details", "Details"], ["price", "Price"], ["visibility", "Visibility"]].map(([id, label]) => (
            <a key={id} href={`#${id}`} className={adminButtonClass("secondary", "sm")}>{label}</a>
          ))}
        </nav>
      </div>

      {/* ── Photos ──────────────────────────────────────────────────────── */}
      <AdminSection
        id="photos"
        title="Photos"
        description="The first photo is what customers see on the shop and collection pages."
      >
        <ProductImageUploader productId={product.id} />

        {images.length === 0 ? (
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            {reference && (
              // eslint-disable-next-line @next/next/no-img-element -- small local reference preview
              <img src={reference.url} alt={reference.alt} width={72} height={90} className="aspect-[4/5] w-[4.5rem] rounded-lg object-cover" />
            )}
            <p className="max-w-sm">
              {reference ? "The shop shows this reference image until you upload a photo of the set." : "Upload a clear photo that shows the set customers will receive."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/60 overflow-hidden rounded-lg border border-border/70 bg-surface">
            {images.map((image, index) => (
              <li key={image.id} className="flex flex-col gap-3 p-3 sm:p-4">
                <div className="flex items-start gap-3 sm:gap-4">
                  {/* Same 4:5 frame the catalogue list and the storefront use, so
                      a photo is cropped the same way wherever it appears. */}
                  <span className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden rounded-md border border-border/70 bg-surface-subtle sm:w-16">
                    {/* eslint-disable-next-line @next/next/no-img-element -- external Storage URL; next/image needs remotePatterns config */}
                    <img
                      src={publicImageUrl(image.storage_path) ?? undefined}
                      alt={image.alt_text || `${product.name} photo ${index + 1}`}
                      className="h-full w-full object-cover object-center"
                    />
                  </span>

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-medium text-foreground">
                        Photo {index + 1}
                      </span>
                      {image.is_primary && <StatusPill tone="accent">Main</StatusPill>}
                    </div>

                    <form action={updateProductImageAltAction} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="product_id" value={product.id} />
                      <input type="hidden" name="image_id" value={image.id} />
                      <Field
                        label="Photo description"
                        htmlFor={`alt-${image.id}`}
                        className="w-full min-w-0 flex-1 sm:min-w-[12rem]"
                        optional
                      >
                        <TextInput
                          id={`alt-${image.id}`}
                          name="alt_text"
                          defaultValue={image.alt_text}
                          placeholder="e.g. Almond set with a deep cherry gloss finish"
                        />
                      </Field>
                      <AdminSubmit type="submit" size="sm" className="w-full sm:w-auto">
                        Save
                      </AdminSubmit>
                    </form>
                  </div>
                </div>

                {/* Indented to line up with the alt-text field on wider screens;
                    on a phone the buttons take the full width so they are
                    comfortably tappable instead of sharing a 256px row. */}
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2 sm:pl-20">
                  {!image.is_primary && (
                    <form action={setPrimaryProductImageAction} className="col-span-2 sm:col-span-1">
                      <input type="hidden" name="product_id" value={product.id} />
                      <input type="hidden" name="image_id" value={image.id} />
                      <AdminSubmit type="submit" size="sm" className="w-full sm:w-auto">
                        Make main photo
                      </AdminSubmit>
                    </form>
                  )}

                  {(["up", "down"] as const).map((direction) => (
                    <form key={direction} action={moveProductImageAction}>
                      <input type="hidden" name="product_id" value={product.id} />
                      <input type="hidden" name="image_id" value={image.id} />
                      <input type="hidden" name="direction" value={direction} />
                      <AdminSubmit
                        type="submit"
                        size="sm"
                        variant="ghost"
                        className="w-full sm:w-auto"
                        disabled={direction === "up" ? index === 0 : index === images.length - 1}
                        aria-label={`Move photo ${index + 1} ${direction}`}
                      >
                        {direction === "up" ? "↑ Move up" : "↓ Move down"}
                      </AdminSubmit>
                    </form>
                  ))}

                  <form action={deleteProductImageAction} className="col-span-2 sm:col-span-1 sm:ml-auto">
                    <input type="hidden" name="product_id" value={product.id} />
                    <input type="hidden" name="image_id" value={image.id} />
                    <AdminSubmit type="submit" size="sm" variant="danger" className="w-full sm:w-auto">
                      Remove
                    </AdminSubmit>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminSection>

      {/* ── Details ─────────────────────────────────────────────────────── */}
      <AdminSection
        id="details"
        title="Details"
        description="How the set is described and classified on the storefront."
        divided
      >
        <form action={updateProductAction} className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-4 sm:p-5">
          <input type="hidden" name="id" value={product.id} />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Product name" htmlFor="p-name">
              <TextInput id="p-name" name="name" defaultValue={product.name} required />
            </Field>
            <Field label="Badge" htmlFor="p-tag" optional hint="A short badge, e.g. “New”.">
              <TextInput id="p-tag" name="tag" defaultValue={product.tag ?? ""} />
            </Field>
          </div>

          <Field label="Subtitle" htmlFor="p-descriptor" optional hint="A short line beneath the product name.">
            <TextInput id="p-descriptor" name="descriptor" defaultValue={product.descriptor} />
          </Field>

          <Field label="Description" htmlFor="p-description" optional>
            <TextArea id="p-description" name="description" defaultValue={product.description} rows={4} />
          </Field>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Field label="Shape" htmlFor="p-shape">
              <TextInput id="p-shape" name="shape" list="product-shapes" defaultValue={product.shape} required />
              <datalist id="product-shapes">
                {["Almond", "Oval", "Square", "Round", "Coffin", "Stiletto", "Squoval"].map((shape) => <option key={shape} value={shape} />)}
              </datalist>
            </Field>
            <Field label="Default length" htmlFor="p-length">
              <Select id="p-length" name="default_length" defaultValue={product.default_length}>
                <option value="Short">Short</option>
                <option value="Medium">Medium</option>
                <option value="Long">Long</option>
              </Select>
            </Field>
            <Field label="Finish" htmlFor="p-finish" optional>
              <TextInput id="p-finish" name="finish" defaultValue={product.finish} />
            </Field>
          </div>

          <Field
            label="What's included"
            htmlFor="p-included"
            optional
            hint="One item per line. Shown in the “What's in the box” list."
          >
            <TextArea
              id="p-included"
              name="included"
              defaultValue={product.included.join("\n")}
              rows={4}
            />
          </Field>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field
              label="Collection"
              htmlFor="p-collection"
              hint={
                product.collections && hiddenCollection
                  ? "This collection is not published, so the set stays hidden from the storefront."
                  : "Group this set with similar designs."
              }
            >
              <Select
                id="p-collection"
                name="collection_id"
                defaultValue={product.collection_id ?? ""}
              >
                <option value="">No collection</option>
                {collections.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.title}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Position in catalogue" htmlFor="p-order" optional hint="Lower numbers appear first.">
              <TextInput
                id="p-order"
                name="display_order"
                type="number"
                defaultValue={product.display_order ?? ""}
              />
            </Field>
          </div>

          <Field
            label="Product URL ending"
            htmlFor="p-slug"
            hint="Changing this breaks any existing link to the product."
          >
            <TextInput id="p-slug" name="slug" defaultValue={product.slug} required />
          </Field>

          <div>
            <AdminSubmit type="submit" variant="primary">
              Save details
            </AdminSubmit>
          </div>
        </form>
      </AdminSection>

      {/* ── Price ───────────────────────────────────────────────────────── */}
      <AdminSection
        id="price"
        title="Price"
        description="Set a price in rupees, or leave it blank to take price requests."
        divided
      >
        <form action={updateProductPriceAction} className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-4 sm:p-5">
          <input type="hidden" name="id" value={product.id} />
          <Field label={`Price (${STORE_CURRENCY})`} htmlFor="p-price" hint="Enter 4500 for Rs 4,500.">
            <TextInput
              id="p-price"
              name="price_pkr"
              type="number"
              inputMode="decimal"
              min="0"
              max="21474836.47"
              step="0.01"
              defaultValue={minorToMajor(product.price_minor) ?? ""}
              className="max-w-xs"
            />
          </Field>
          <div>
            <AdminSubmit type="submit" variant="primary">
              Save price
            </AdminSubmit>
          </div>
        </form>
      </AdminSection>

      {/* ── Visibility ──────────────────────────────────────────────────── */}
      <AdminSection
        id="visibility"
        title="Visibility"
        description={hiddenCollection ? "Choose a visible collection before publishing this set to the shop." : "Choose whether customers can see this set."}
        divided
      >
        <form action={updateProductVisibilityAction} className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-4 sm:p-5">
          <input type="hidden" name="id" value={product.id} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CheckboxField
              name="is_active"
              label="Published"
              description="Visible on the shop, collections and search."
              defaultChecked={product.is_active}
            />
            <CheckboxField
              name="featured"
              label="Featured"
              description="Eligible for featured placements."
              defaultChecked={product.featured}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <AdminSubmit type="submit" variant="primary">
              Save visibility
            </AdminSubmit>
            {product.collection_id === null && (
              <Link
                href="/admin/catalogue?collection=none"
                className="text-[13px] text-muted-foreground hover:text-foreground"
              >
                Other sets with no collection
              </Link>
            )}
          </div>
        </form>
      </AdminSection>

      {/* ── Archive / delete ────────────────────────────────────────────── */}
      <div id="danger" className="scroll-mt-24">
        <ProductLifecyclePanel
          productId={product.id}
          productName={product.name}
          slug={product.slug}
          archived={product.archived_at !== null}
        />
      </div>
    </div>
  );
}
