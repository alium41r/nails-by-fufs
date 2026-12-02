import React from "react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Link from "next/link";
import type { Metadata } from "next";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { ProductOptions } from "@/components/shop/ProductOptions";
import { ProductCard } from "@/components/shop/ProductCard";
import { StudioBoundary } from "@/components/studio/StudioBoundary";
import { StudioProductText, StudioTagBadge } from "@/components/studio/StudioText";
import { ProductStudioStrip } from "@/components/studio/ProductStudioStrip";
import { StudioIncludedList } from "@/components/studio/StudioIncludedList";
import { WhatsAppIcon } from "@/components/ui/BrandIcons";
import { getStorefrontCatalogue } from "@/lib/catalogue-server";
import { productBySlug, relatedProducts as getRelatedProducts } from "@/lib/catalogue";
import { getSiteContent } from "@/lib/site-content";
import { whatsAppNumberFor } from "@/lib/site-content-schema";
import { whatsAppLink } from "@/lib/whatsapp";
import { ArrowRight, Hand, MessageCircle, RefreshCw } from "lucide-react";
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

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { products } = await getStorefrontCatalogue();
  const product = productBySlug(products, slug);

  if (!product) {
    return {
      title: "Product Not Found — Nails by Fufs",
    };
  }

  return {
    title: `${product.name} — Nails by Fufs`,
    description: product.description,
  };
}

/**
 * The absolute URL of this page, for the WhatsApp question message.
 *
 * There is no configured site origin, so it is rebuilt from the request. The
 * value only ever lands in a message the visitor sends from their own phone, so
 * a spoofed Host header can mislead nobody but the person who spoofed it. When
 * no host is available the message carries the path alone.
 */
async function pageUrl(path: string): Promise<string> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  if (!host) return path;
  const forwardedProto = requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isLocal = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  const proto = forwardedProto || (isLocal ? "http" : "https");
  return `${proto}://${host}${path}`;
}

const TRUST_POINTS = [
  {
    icon: Hand,
    title: "Made by hand",
    text: "Painted and finished by Fufs in Lahore.",
  },
  {
    icon: MessageCircle,
    title: "Pay after we confirm",
    text: "Send a request — we message you to confirm first.",
  },
  {
    icon: RefreshCw,
    title: "Wear again",
    text: "Gentle removal means you can reuse your set.",
  },
] as const;

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const [{ products }, content] = await Promise.all([getStorefrontCatalogue(), getSiteContent()]);
  const product = productBySlug(products, slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = getRelatedProducts(products, product.slug, 4);
  const hasCollection = product.collectionSlug !== "";
  const url = await pageUrl(`/product/${product.slug}`);
  const askHref = whatsAppLink(
    whatsAppNumberFor(content.contact),
    `Hi Fufs! I have a question about ${product.name} (${url}).`,
  );

  return (
    <StudioBoundary products={products} currentProduct={product}>
      <Shell>
        <div className="bg-background pb-16 pt-4 sm:pb-24 sm:pt-8">
          <Container size="wide">
            <div className="flex flex-col gap-16 sm:gap-24">
              <div className="flex flex-col gap-4 sm:gap-6">
                <Breadcrumbs
                  items={[
                    { label: "Shop", href: "/shop" },
                    ...(hasCollection
                      ? [{ label: product.collectionName, href: `/collections/${product.collectionSlug}` }]
                      : []),
                  ]}
                />

                {/* Gallery left, details right (sticky on desktop) */}
                <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-14 xl:gap-20">
                  <div className="lg:col-span-7">
                    <ProductGallery
                      images={product.images}
                      productName={product.name}
                      productId={product.id}
                      productSlug={product.slug}
                    />
                  </div>

                  <div className="flex flex-col gap-7 lg:sticky lg:top-28 lg:col-span-5">
                    <div className="flex flex-col gap-3">
                      <div className="flex min-h-6 items-center justify-between gap-3">
                        {hasCollection ? (
                          <Link
                            href={`/collections/${product.collectionSlug}`}
                            className="eyebrow rounded-full text-accent transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            {product.collectionName}
                          </Link>
                        ) : (
                          <span />
                        )}
                        <StudioTagBadge product={product} />
                      </div>

                      <StudioProductText
                        product={product}
                        field="name"
                        as="h1"
                        className="font-display text-4xl font-light leading-[1.05] tracking-tight text-foreground text-balance sm:text-5xl"
                      />

                      <StudioProductText
                        product={product}
                        field="descriptor"
                        as="p"
                        className="text-sm text-muted-foreground"
                      />

                      <StudioProductText
                        product={product}
                        field="price"
                        as="p"
                        className="pt-1 text-2xl font-medium tracking-tight text-foreground sm:text-[1.75rem]"
                      />
                    </div>

                    {/* Studio Mode Quick Inspector Strip */}
                    <ProductStudioStrip product={product} />

                    <StudioProductText
                      product={product}
                      field="description"
                      as="p"
                      className="text-sm leading-relaxed text-muted-foreground sm:text-base"
                    />

                    {/* Size, length & add to bag */}
                    <ProductOptions product={product} />

                    {askHref && (
                      <a
                        href={askHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/ask -mt-2 inline-flex min-h-11 items-center justify-center gap-2 self-center rounded-full px-4 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <WhatsAppIcon className="size-4 text-accent" />
                        <span className="underline decoration-border underline-offset-4 group-hover/ask:decoration-foreground"><PageText id="product.ask" label="Link">
                          Ask about this set on WhatsApp
                        </PageText></span>
                      </a>
                    )}

                    {/* Calm trust row */}
                    <ul className="grid grid-cols-3 gap-2 rounded-2xl border border-border/70 bg-surface-subtle/50 p-3 sm:gap-4 sm:p-4">
                      {TRUST_POINTS.map(({ icon: Icon, title, text }, index) => (
                        <li key={title} className="flex flex-col items-center gap-1.5 text-center">
                          <span className="inline-flex size-9 items-center justify-center rounded-full bg-accent-subtle text-accent">
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <span className="text-xs font-medium text-foreground"><PageText id={`product.trust.${index}.title`} label="Title">{title}</PageText></span>
                          <span className="hidden text-[11px] leading-snug text-muted-foreground sm:block"><PageText id={`product.trust.${index}.text`} label="Text">{text}</PageText></span>
                        </li>
                      ))}
                    </ul>

                    <details className="group/box rounded-2xl border border-border/70 bg-surface px-4 open:pb-4 sm:px-5" open>
                      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden"><PageText id="product.box.title" label="Title">
                        What&apos;s in the box
                        </PageText><span aria-hidden="true" className="text-lg leading-none text-muted-foreground transition-transform group-open/box:rotate-45">
                          +
                        </span>
                      </summary>
                      <div className="text-sm leading-relaxed">
                        <StudioIncludedList product={product} />
                      </div>
                    </details>
                  </div>
                </div>
              </div>

              {relatedProducts.length > 0 && (
                <section aria-labelledby="related-heading" className="flex flex-col gap-6 sm:gap-8">
                  <div className="flex items-end justify-between gap-4">
                    <div className="flex flex-col gap-1.5">
                      <span className="eyebrow text-accent"><PageText id="product.related.eyebrow" label="Eyebrow">More to love</PageText></span>
                      <h2
                        id="related-heading"
                        className="font-display text-3xl font-light tracking-tight text-foreground sm:text-4xl"
                      ><PageText id="product.related.title" label="Title">
                        You might also like
                      </PageText></h2>
                    </div>

                    <Link
                      href="/shop"
                      className="group/all inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span><PageText id="product.related.all" label="Link">See all</PageText></span>
                      <ArrowRight className="size-4 text-accent transition-transform group-hover/all:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-4 lg:gap-x-8">
                    {relatedProducts.map((rel) => (
                      <ProductCard key={rel.id} product={rel} />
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
