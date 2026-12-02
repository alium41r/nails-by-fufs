"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, Ruler, ShoppingBag, X } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { ImagePlaceholder } from "@/components/media/ImagePlaceholder";
import { CartLoading } from "@/components/layout/LoadingShapes";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/providers/CartProvider";
import { describeCart, type CartCatalogue } from "@/lib/cart-view";
import { MAX_QUANTITY_PER_LINE } from "@/lib/order-validation";
import { SIZE_LABELS } from "@/lib/fit-profile";
import { useFitProfile } from "@/lib/use-fit-profile";
import { setCount } from "@/lib/tracking";
import { PageText } from "@/components/studio/InlineEdit";

export function CartContent({ catalogue }: { catalogue: CartCatalogue }) {
  const { items, totalItems, hydrated, updateQuantity, removeItem } = useCart();
  const { profile } = useFitProfile();
  const { lines, subtotal, hasUnavailable } = describeCart(items, catalogue);

  if (!hydrated) return <CartLoading />;

  if (items.length === 0) {
    return (
      <div className="bg-background py-16 sm:py-24">
        <Container size="narrow">
          <div className="mx-auto flex max-w-md animate-rise flex-col items-center gap-6 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-accent-subtle text-accent">
              <ShoppingBag className="size-7" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-4xl font-light tracking-tight text-balance text-foreground"><PageText id="cart.empty.title" label="Title">
                Your bag is empty
              </PageText></h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base"><PageText id="cart.empty.text" label="Text">
                Find a set you love and it will wait for you here.
              </PageText></p>
            </div>
            <Button href="/shop" size="lg" rightIcon={<ArrowRight className="size-4" aria-hidden="true" />}><PageText id="cart.empty.button" label="Button">
              Browse sets
            </PageText></Button>
            <Link href="/track" className="text-sm text-muted-foreground underline-offset-4 hover:text-accent hover:underline"><PageText id="cart.empty.track" label="Link">
              Already ordered? Track your order
            </PageText></Link>
          </div>
        </Container>
      </div>
    );
  }

  const savedSize = profile ? SIZE_LABELS[profile.recommended] : null;

  return (
    <div className="bg-background py-10 sm:py-14">
      <Container size="default">
        <div className="flex flex-col gap-8">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="eyebrow text-accent"><PageText id="cart.eyebrow" label="Eyebrow">Your bag</PageText></span>
              <h1 className="font-display text-4xl font-light tracking-tight text-foreground sm:text-5xl">
                {setCount(totalItems)}
              </h1>
            </div>
            {savedSize && (
              <Link
                href="/size-guide"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm text-muted-foreground transition-colors hover:border-accent/60 hover:text-foreground"
              >
                <Ruler className="size-4 text-accent" aria-hidden="true" />
                Your saved size: <strong className="font-semibold text-foreground">{savedSize}</strong>
              </Link>
            )}
          </header>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
            <ul className="flex flex-col gap-3 lg:col-span-7" aria-label="Sets in your bag">
              {lines.map((item) => {
                const sizeDiffers =
                  profile !== null && item.available && item.size !== profile.recommended;
                const description = `${item.name} (${item.sizeLabel}, ${item.length})`;
                return (
                  <li key={item.id} className="card flex gap-4 p-3 sm:p-4">
                    <Link
                      href={`/product/${item.productSlug}`}
                      className="w-20 shrink-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-24"
                      aria-label={`View ${item.name}`}
                    >
                      <ImagePlaceholder
                        ratio="portrait"
                        src={item.photoUrl}
                        label={item.name.charAt(0)}
                        alt=""
                        sizes="96px"
                        className="p-2"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/product/${item.productSlug}`}
                            className="line-clamp-2 font-display text-xl font-light leading-tight text-foreground transition-colors hover:text-accent"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            Size {item.sizeLabel} · {item.length}
                            {item.shape ? ` · ${item.shape}` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remove ${description}`}
                          className="-mr-1 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-danger focus-visible:outline-2 focus-visible:outline-ring"
                        >
                          <X className="size-4" aria-hidden="true" />
                        </button>
                      </div>

                      {!item.available && (
                        <p className="rounded-xl bg-danger-subtle px-3 py-2 text-sm text-danger">
                          This set is no longer available. Please remove it to continue.
                        </p>
                      )}

                      {sizeDiffers && (
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {profile.recommended === "custom"
                            ? "Your saved measurements suggest a custom fit — mention it in your order notes."
                            : `Your saved size is ${savedSize}. Happy with ${item.sizeLabel}? Change it on the set's page if not.`}
                        </p>
                      )}

                      <div className="mt-auto flex items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-full border border-border bg-surface-subtle/60">
                          <button
                            type="button"
                            aria-label={`One fewer ${description}`}
                            disabled={item.quantity <= 1}
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="grid size-11 place-items-center rounded-full text-foreground transition-colors hover:text-accent disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-ring"
                          >
                            <Minus className="size-4" aria-hidden="true" />
                          </button>
                          <span className="min-w-6 text-center text-sm font-semibold tabular-nums text-foreground" aria-live="polite">
                            <span className="sr-only">Quantity </span>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`One more ${description}`}
                            disabled={item.quantity >= MAX_QUANTITY_PER_LINE}
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="grid size-11 place-items-center rounded-full text-foreground transition-colors hover:text-accent disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-ring"
                          >
                            <Plus className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                        <span className="text-right text-sm font-semibold text-foreground">{item.price}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside className="card shadow-soft flex flex-col gap-5 p-5 sm:p-6 lg:sticky lg:top-28 lg:col-span-5" aria-label="Bag total">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-sm text-muted-foreground"><PageText id="cart.subtotal" label="Label">Subtotal</PageText></span>
                <span className="text-xl font-semibold text-foreground">
                  {hasUnavailable ? "—" : subtotal}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground"><PageText id="cart.note" label="Note">
                No payment now. Fufs confirms your order on WhatsApp, then arranges delivery and payment with you.
              </PageText></p>
              {hasUnavailable ? (
                <p role="alert" className="rounded-xl bg-danger-subtle px-4 py-3 text-sm text-danger">
                  Remove the unavailable set to continue.
                </p>
              ) : (
                <Button href="/checkout" size="lg" fullWidth rightIcon={<ArrowRight className="size-4" aria-hidden="true" />}><PageText id="cart.checkout" label="Button">
                  Checkout
                </PageText></Button>
              )}
              <Link href="/shop" className="text-center text-sm text-muted-foreground hover:text-accent"><PageText id="cart.keep" label="Link">
                Keep shopping
              </PageText></Link>
            </aside>
          </div>
        </div>
      </Container>
    </div>
  );
}
