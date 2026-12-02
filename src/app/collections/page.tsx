import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { ImagePlaceholder } from "@/components/media/ImagePlaceholder";
import { collectionReferencePhoto } from "@/lib/nail-photography";
import { StudioBoundary } from "@/components/studio/StudioBoundary";
import { StudioCardFrame } from "@/components/studio/StudioCardFrame";
import { StudioCollectionText } from "@/components/studio/StudioText";
import { getStorefrontCatalogue } from "@/lib/catalogue-server";
import { productsInCollection } from "@/lib/catalogue";
import { Button } from "@/components/ui/Button";
import { ArrowRight, Sparkles } from "lucide-react";
import { PageText } from "@/components/studio/InlineEdit";

export const metadata: Metadata = {
  title: "Collections — Nails by Fufs",
  description: "Browse every Nails by Fufs collection of handmade press-on nails.",
};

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

export default async function CollectionsPage() {
  const { collections, products } = await getStorefrontCatalogue();

  const featuredCollection = collections.find((c) => c.featured) || collections[0];

  if (!featuredCollection) {
    return (
      <StudioBoundary collections={collections} products={products}>
        <Shell>
          <Container size="wide">
            <div className="card my-16 flex flex-col items-center gap-4 px-6 py-16 text-center">
              <h1 className="font-display text-3xl font-light text-foreground"><PageText id="collections.soon.title" label="Title">Collections are coming soon</PageText></h1>
              <p className="max-w-sm text-sm text-muted-foreground"><PageText id="collections.soon.text" label="Text">In the meantime, browse every set in the shop.</PageText></p>
              <Button href="/shop" variant="primary" size="md"><PageText id="collections.soon.button" label="Button">
                Browse all sets
              </PageText></Button>
            </div>
          </Container>
        </Shell>
      </StudioBoundary>
    );
  }

  const secondaryCollections = collections.filter((c) => c.slug !== featuredCollection.slug);
  const featuredCount = productsInCollection(products, featuredCollection.slug).length;

  return (
    <StudioBoundary collections={collections} products={products}>
      <Shell>
        <div className="bg-background pb-16 pt-8 sm:pb-24 sm:pt-12">
          <Container size="wide">
            <div className="flex flex-col gap-12 sm:gap-16 lg:gap-20">
              <header className="flex flex-col gap-2 animate-rise">
                <span className="eyebrow text-accent"><PageText id="collections.hero.eyebrow" label="Eyebrow">Collections</PageText></span>
                <h1 className="font-display text-4xl font-light tracking-tight text-foreground text-balance sm:text-5xl lg:text-6xl"><PageText id="collections.hero.title" label="Title">
                  Find your edit
                </PageText></h1>
                <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base"><PageText id="collections.hero.text" label="Intro">
                  Small series of sets, each with its own mood. Every one is made by hand.
                </PageText></p>
              </header>

              {/* Featured collection: big cover with text overlaid */}
              <StudioCardFrame
                entityType="collection"
                id={featuredCollection.slug}
                name={featuredCollection.title}
                isMissingImage={!featuredCollection.coverImageUrl}
                featured={featuredCollection.featured}
              >
                <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-12">
                  <Link
                    href={`/collections/${featuredCollection.slug}`}
                    className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring lg:col-span-7"
                    aria-label={`View ${featuredCollection.title}`}
                  >
                    <ImagePlaceholder
                      ratio="classic"
                      src={featuredCollection.coverImageUrl ?? collectionReferencePhoto(featuredCollection.slug)?.url}
                      alt=""
                      label={featuredCollection.title}
                      sizes="(max-width: 1023px) 94vw, 56vw"
                      interactive
                      eager
                      className="w-full rounded-3xl"
                    />
                  </Link>

                  <div className="flex flex-col gap-3 lg:col-span-5">
                    <StudioCollectionText
                      collection={featuredCollection}
                      field="tag"
                      fallback="Featured"
                      as="span"
                      className="eyebrow text-accent"
                    />
                    <StudioCollectionText
                      collection={featuredCollection}
                      field="title"
                      as="h2"
                      className="font-display text-3xl font-light tracking-tight text-foreground text-balance sm:text-4xl lg:text-5xl"
                    />
                    <StudioCollectionText
                      collection={featuredCollection}
                      field="subtitle"
                      as="p"
                      className="text-sm text-muted-foreground"
                    />
                    <StudioCollectionText
                      collection={featuredCollection}
                      field="description"
                      as="p"
                      className="text-sm leading-relaxed text-muted-foreground sm:text-base"
                    />
                    <div className="flex flex-wrap items-center gap-4 pt-3">
                      <Button
                        href={`/collections/${featuredCollection.slug}`}
                        variant="primary"
                        size="md"
                        rightIcon={<ArrowRight className="size-4" aria-hidden="true" />}
                      ><PageText id="collections.featured.button" label="Button">
                        View collection
                      </PageText></Button>
                      <span className="text-sm text-muted-foreground">
                        {featuredCount} {featuredCount === 1 ? "set" : "sets"}
                      </span>
                    </div>
                  </div>
                </div>
              </StudioCardFrame>

              {secondaryCollections.length > 0 && (
                <section aria-labelledby="more-collections" className="flex flex-col gap-6 sm:gap-8">
                  <h2
                    id="more-collections"
                    className="font-display text-2xl font-light tracking-tight text-foreground sm:text-3xl"
                  ><PageText id="collections.more.title" label="Title">
                    More collections
                  </PageText></h2>

                  <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:gap-x-8">
                    {secondaryCollections.map((col) => {
                      const productCount = productsInCollection(products, col.slug).length;

                      return (
                        <StudioCardFrame
                          key={col.slug}
                          entityType="collection"
                          id={col.slug}
                          name={col.title}
                          isMissingImage={!col.coverImageUrl}
                          featured={col.featured}
                        >
                          <Link
                            href={`/collections/${col.slug}`}
                            className="group/col flex w-full flex-col gap-4 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                          >
                            <ImagePlaceholder
                              ratio="classic"
                              src={col.coverImageUrl ?? collectionReferencePhoto(col.slug)?.url}
                              alt=""
                              label={col.title}
                              sizes="(max-width: 639px) 94vw, 46vw"
                              interactive
                              className="w-full"
                            />

                            <div className="flex flex-col gap-1.5 px-1">
                              <div className="flex items-center justify-between gap-3">
                                <span className="eyebrow text-accent">{col.tag || "Collection"}</span>
                                <span className="text-xs text-muted-foreground">
                                  {productCount} {productCount === 1 ? "set" : "sets"}
                                </span>
                              </div>
                              <StudioCollectionText
                                collection={col}
                                field="title"
                                as="h3"
                                className="font-display text-2xl font-light text-foreground transition-colors group-hover/col:text-accent sm:text-3xl"
                              />
                              <StudioCollectionText
                                collection={col}
                                field="description"
                                as="p"
                                className="line-clamp-2 text-sm leading-relaxed text-muted-foreground"
                              />
                            </div>
                          </Link>
                        </StudioCardFrame>
                      );
                    })}
                  </div>
                </section>
              )}

              <section
                aria-labelledby="custom-prompt"
                className="relative overflow-hidden rounded-3xl border border-border bg-surface-subtle/60 px-6 py-10 text-center sm:px-12 sm:py-14"
              >
                <div aria-hidden="true" className="pointer-events-none absolute -left-24 -bottom-24 size-72 rounded-full bg-accent/15 blur-3xl" />
                <div className="relative mx-auto flex max-w-xl flex-col items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 eyebrow text-accent">
                    <Sparkles className="size-3.5" aria-hidden="true" /><PageText id="collections.custom.eyebrow" label="Eyebrow">
                    Custom sets
                  </PageText></span>
                  <h2 id="custom-prompt" className="font-display text-3xl font-light tracking-tight text-foreground text-balance sm:text-4xl"><PageText id="collections.custom.title" label="Title">
                    Have something else in mind?
                  </PageText></h2>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base"><PageText id="collections.custom.text" label="Text">
                    A colour to match an outfit, a bridal set, or art of your own — tell Fufs and she&apos;ll make it.
                  </PageText></p>
                  <div className="pt-3">
                    <Button href="/custom" variant="primary" size="md"><PageText id="collections.custom.button" label="Button">
                      Request a custom set
                    </PageText></Button>
                  </div>
                </div>
              </section>
            </div>
          </Container>
        </div>
      </Shell>
    </StudioBoundary>
  );
}
