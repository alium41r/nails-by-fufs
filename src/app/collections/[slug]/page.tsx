import React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ProductCard } from "@/components/shop/ProductCard";
import { StudioBoundary } from "@/components/studio/StudioBoundary";
import { StudioCollectionText } from "@/components/studio/StudioText";
import { CollectionCoverVisual } from "@/components/studio/CollectionCoverVisual";
import { getStorefrontCatalogue } from "@/lib/catalogue-server";
import { collectionBySlug, productsInCollection } from "@/lib/catalogue";
import { ImagePlaceholder } from "@/components/media/ImagePlaceholder";
import { Button } from "@/components/ui/Button";
import { collectionReferencePhoto } from "@/lib/nail-photography";
import { ArrowRight } from "lucide-react";
import { PageText } from "@/components/studio/InlineEdit";

/*
 * `force-dynamic` is no longer needed here.
 *
 * It existed because the catalogue read was request-scoped: re-rendering on every
 * request was the only way to show a live catalogue. That read is now cached across
 * requests and expired by `invalidateCatalogue()` on every catalogue write, so
 * freshness is event-driven rather than a property of the route's render mode.
 *
 * The route still renders dynamically, and deliberately so — `<StudioBoundary>`
 * checks the admin session through `cookies()` on every page, which is inherently
 * request-time work. What changed is the *cost* of that render: it now assembles
 * from a cached catalogue instead of issuing three database queries to another
 * region, which is what took the route's time-to-first-byte from ~385 ms to ~11 ms.
 */

interface CollectionDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: CollectionDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { collections } = await getStorefrontCatalogue();
  const collection = collectionBySlug(collections, slug);

  if (!collection) {
    return {
      title: "Collection Not Found — Nails by Fufs",
    };
  }

  return {
    title: `${collection.title} — Nails by Fufs`,
    description: collection.description,
  };
}

export default async function CollectionDetailPage({
  params,
}: CollectionDetailPageProps) {
  const { slug } = await params;
  const { collections, products } = await getStorefrontCatalogue();
  const collection = collectionBySlug(collections, slug);

  if (!collection) {
    notFound();
  }

  const collectionProducts = productsInCollection(products, collection.slug);
  const otherCollections = collections.filter((c) => c.slug !== collection.slug);

  return (
    <StudioBoundary
      collections={collections}
      products={products}
      currentCollection={collection}
    >
      <Shell>
        <div className="bg-background pb-16 pt-4 sm:pb-24 sm:pt-8">
          <Container size="wide">
            <div className="flex flex-col gap-12 sm:gap-16">
              <div className="flex flex-col gap-6 sm:gap-8">
                <Breadcrumbs
                  items={[
                    { label: "Shop", href: "/shop" },
                    { label: "Collections", href: "/collections" },
                    { label: collection.title },
                  ]}
                />

                {/* Editorial header: copy beside a rounded cover */}
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
                  <div className="flex flex-col gap-3 lg:col-span-5 animate-rise">
                    <StudioCollectionText
                      collection={collection}
                      field="tag"
                      fallback="Collection"
                      as="span"
                      className="eyebrow text-accent"
                    />
                    <StudioCollectionText
                      collection={collection}
                      field="title"
                      as="h1"
                      className="font-display text-4xl font-light tracking-tight text-foreground text-balance sm:text-5xl lg:text-6xl"
                    />
                    <StudioCollectionText
                      collection={collection}
                      field="subtitle"
                      as="p"
                      className="text-sm text-muted-foreground"
                    />
                    <StudioCollectionText
                      collection={collection}
                      field="description"
                      as="p"
                      className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base"
                    />
                    <p className="pt-2 text-sm text-foreground">
                      {collectionProducts.length} {collectionProducts.length === 1 ? "set" : "sets"}
                    </p>
                  </div>

                  <div className="lg:col-span-7">
                    <CollectionCoverVisual
                      collection={collection}
                      ratio="classic"
                      className="rounded-3xl border-border/60 [&>div]:max-h-none [&>div]:rounded-none [&>div]:border-0"
                    />
                  </div>
                </div>
              </div>

              <section aria-labelledby="collection-sets" className="flex flex-col gap-6 sm:gap-8">
                <h2 id="collection-sets" className="sr-only">
                  Sets in {collection.title}
                </h2>

                {collectionProducts.length > 0 ? (
                  <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-12 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8">
                    {collectionProducts.map((product, index) => (
                      <ProductCard key={product.id} product={product} priority={index < 4} />
                    ))}
                  </div>
                ) : (
                  <div className="card flex flex-col items-center gap-4 px-6 py-14 text-center">
                    <h3 className="font-display text-2xl font-light text-foreground"><PageText id="collection.empty.title" label="Title">New sets are on the way</PageText></h3>
                    <p className="max-w-sm text-sm text-muted-foreground"><PageText id="collection.empty.text" label="Text">
                      Nothing is available in this collection right now. Have a look at the rest of the shop.
                    </PageText></p>
                    <Button href="/shop" variant="primary" size="md"><PageText id="collection.empty.button" label="Button">
                      Browse all sets
                    </PageText></Button>
                  </div>
                )}
              </section>

              {otherCollections.length > 0 && (
                <section aria-labelledby="other-collections" className="flex flex-col gap-6 border-t border-border pt-12 sm:pt-16">
                  <div className="flex items-end justify-between gap-4">
                    <h2
                      id="other-collections"
                      className="font-display text-2xl font-light tracking-tight text-foreground sm:text-3xl"
                    ><PageText id="collection.more.title" label="Title">
                      More collections
                    </PageText></h2>
                    <Link
                      href="/collections"
                      className="group/all inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span><PageText id="collection.more.all" label="Link">See all</PageText></span>
                      <ArrowRight className="size-4 text-accent transition-transform group-hover/all:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                    {otherCollections.map((other) => (
                      <Link
                        key={other.slug}
                        href={`/collections/${other.slug}`}
                        className="group/other flex items-center gap-4 rounded-2xl border border-border bg-surface p-3 transition-[border-color,box-shadow] hover:border-accent/50 hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-4"
                      >
                        <ImagePlaceholder
                          ratio="square"
                          src={other.coverImageUrl ?? collectionReferencePhoto(other.slug)?.url}
                          alt=""
                          label=""
                          sizes="96px"
                          className="w-20 shrink-0 rounded-xl p-0 sm:w-24"
                        />
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="eyebrow text-accent">{other.tag || "Collection"}</span>
                          <span className="font-display text-xl font-light text-foreground transition-colors group-hover/other:text-accent sm:text-2xl">
                            {other.title}
                          </span>
                          <span className="line-clamp-1 text-xs text-muted-foreground sm:text-sm">{other.description}</span>
                        </div>
                        <ArrowRight className="size-4 shrink-0 text-accent transition-transform group-hover/other:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </Container>
        </div>
      </Shell>
    </StudioBoundary>
  );
}
