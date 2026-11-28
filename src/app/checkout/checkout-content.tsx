"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ShoppingBag } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { CheckoutSummary } from "@/components/checkout/CheckoutSummary";
import { useCart } from "@/providers/CartProvider";
import { placeOrder } from "@/app/cart/actions";
import { describeCart, type CartCatalogue } from "@/lib/cart-view";
import { formatPrice } from "@/lib/currency";
import {
  CHECKOUT_FIELD_LIMITS,
  CHECKOUT_FIELD_ORDER,
  INITIAL_CHECKOUT_STATE,
  checkoutFieldId,
  trimCheckoutForm,
  validateCheckoutField,
  validateCheckoutForm,
  type CheckoutErrors,
  type CheckoutFieldName,
  type CheckoutFormState,
} from "@/data/checkout";

function SectionHeader({
  title,
  description,
  id,
}: {
  title: string;
  description?: string;
  id: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <h2 id={id} className="font-display font-light text-2xl sm:text-3xl text-foreground">
        {title}
      </h2>
      {description && (
        <p className="text-xs sm:text-sm text-muted-foreground font-sans">{description}</p>
      )}
    </div>
  );
}

function AlertBanner({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 p-3 text-left"
    >
      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="flex flex-col gap-10 animate-pulse" aria-busy="true" aria-label="Loading checkout">
      <div className="flex flex-col gap-3 border-b border-border pb-6">
        <div className="h-3 w-24 bg-surface-subtle" />
        <div className="h-10 w-56 bg-surface-subtle" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 xl:gap-20">
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-5 order-last lg:order-first">
          <div className="h-8 w-48 bg-surface-subtle" />
          <div className="h-11 w-full bg-surface-subtle" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="h-11 bg-surface-subtle" />
            <div className="h-11 bg-surface-subtle" />
          </div>
        </div>
        <div className="lg:col-span-5 xl:col-span-4 order-first lg:order-last">
          <div className="h-16 lg:h-80 bg-surface-subtle border border-border" />
        </div>
      </div>
    </div>
  );
}

export function CheckoutContent({ catalogue, country }: { catalogue: CartCatalogue; country: string }) {
  const { items, totalItems, hydrated, removeOrderedItems } = useCart();
  const { lines, subtotal, hasUnavailable } = describeCart(items, catalogue);

  const [formData, setFormData] = useState<CheckoutFormState>(() => ({ ...INITIAL_CHECKOUT_STATE, country }));
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [showValidationBanner, setShowValidationBanner] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitDetails, setSubmitDetails] = useState<string[]>([]);
  const [receipt, setReceipt] = useState<{ orderId: string; subtotal: number | null; email: string } | null>(null);
  const submissionRef = useRef<{ token: string; contents: string } | null>(null);
  const postingRef = useRef(false);
  const receiptHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (receipt) {
      receiptHeading.current?.focus();
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [receipt]);

  const errorCount = Object.keys(errors).length;

  const handleChange = (field: CheckoutFieldName, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // Format errors surface as soon as a filled field is left; "required" errors
  // wait until submit so tabbing through the form is never punished.
  const handleBlur = (field: CheckoutFieldName) => {
    if (!formData[field].trim()) return;
    const message = validateCheckoutField(field, formData[field]);
    if (message) setErrors((prev) => ({ ...prev, [field]: message }));
  };

  const focusField = (field: CheckoutFieldName) => {
    document.getElementById(checkoutFieldId(field))?.focus();
  };

  // Inputs are disabled while submitting, and a disabled input cannot take
  // focus — so a field flagged by the server is focused once they re-enable.
  const pendingFocusRef = useRef<CheckoutFieldName | null>(null);
  useEffect(() => {
    if (!isSubmitting && pendingFocusRef.current) {
      document.getElementById(checkoutFieldId(pendingFocusRef.current))?.focus();
      pendingFocusRef.current = null;
    }
  }, [isSubmitting]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (postingRef.current || items.length === 0 || hasUnavailable) return;

    const validationErrors = validateCheckoutForm(formData);
    setErrors(validationErrors);
    setSubmitError(null);
    setSubmitDetails([]);

    const firstInvalid = CHECKOUT_FIELD_ORDER.find((field) => validationErrors[field]);
    if (firstInvalid) {
      setShowValidationBanner(true);
      focusField(firstInvalid);
      return;
    }
    setShowValidationBanner(false);

    postingRef.current = true;
    setIsSubmitting(true);

    try {
      const contact = trimCheckoutForm(formData);
      const orderItems = items.map(({ productId, size, length, quantity }) => ({ productId, size, length, quantity }));
      const contents = JSON.stringify({ orderItems, contact });
      if (submissionRef.current?.contents !== contents) {
        submissionRef.current = { token: crypto.randomUUID(), contents };
      }
      const result = await placeOrder({ orderToken: submissionRef.current.token, items: orderItems, contact });

      if (result.ok) {
        setReceipt({ orderId: result.order.orderId, subtotal: result.order.totalMinor, email: contact.email });
        removeOrderedItems(items);
        return;
      }

      const fieldErrors = result.fieldErrors ?? {};
      setErrors(fieldErrors);
      setSubmitError(result.message);
      setSubmitDetails(result.details ?? []);
      pendingFocusRef.current = CHECKOUT_FIELD_ORDER.find((field) => fieldErrors[field]) ?? null;
    } catch {
      setSubmitError("We could not process your checkout just now. Your bag is unchanged — please try again.");
    } finally {
      postingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const fieldProps = (field: CheckoutFieldName) => ({
    id: checkoutFieldId(field),
    name: field,
    value: formData[field],
    error: errors[field],
    maxLength: CHECKOUT_FIELD_LIMITS[field],
    disabled: isSubmitting,
    "aria-invalid": errors[field] ? (true as const) : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      handleChange(field, e.target.value),
    onBlur: () => handleBlur(field),
  });

  return (
    <div className="py-10 sm:py-14 lg:py-18 bg-background">
      <Container size="wide">
        {!hydrated ? (
          <CheckoutSkeleton />
        ) : receipt ? (
          <div className="mx-auto max-w-lg border border-border bg-surface px-6 py-10 sm:p-12 flex flex-col items-start gap-5">
            <CheckCircle2 className="h-7 w-7 text-accent" aria-hidden="true" />
            <h1 ref={receiptHeading} tabIndex={-1} className="font-display text-4xl text-foreground focus:outline-none">Request received</h1>
            <p className="text-muted-foreground">We’ll contact you at <strong className="break-all text-foreground">{receipt.email}</strong> to confirm your order, delivery and payment.</p>
            <dl className="w-full border-y border-border py-4 space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <dt className="text-muted-foreground">Order reference</dt>
                <dd className="font-mono uppercase">{receipt.orderId.slice(0, 8)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Set subtotal</dt>
                <dd>{receipt.subtotal === null ? "We’ll send a quote" : formatPrice(receipt.subtotal)}</dd>
              </div>
            </dl>
            <Button href="/shop" variant="outline">Continue shopping</Button>
          </div>
        ) : items.length === 0 ? (
          /* Calm empty state — nothing to check out */
          <div className="py-20 sm:py-28 text-center flex flex-col items-center gap-6 max-w-md mx-auto">
            <div className="w-14 h-14 rounded-full bg-surface-subtle border border-border flex items-center justify-center text-muted-foreground">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-2">
              <span className="eyebrow text-accent tracking-[0.2em]">Checkout</span>
              <h1 className="font-display font-light text-3xl sm:text-4xl text-foreground tracking-tight">
                Your bag is empty.
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed font-sans">
                Add a set to your bag before checking out.
              </p>
            </div>
            <div className="pt-2">
              <Button href="/shop" variant="primary" size="md" className="min-w-[200px]">
                Browse sets
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-8 sm:gap-10 lg:gap-12">
            {/* Header */}
            <div className="flex flex-col gap-5 border-b border-border pb-6">
              <Breadcrumbs
                items={[
                  { label: "Home", href: "/" },
                  { label: "Bag", href: "/cart" },
                  { label: "Checkout" },
                ]}
              />
              <div className="flex flex-col gap-2">
                <h1 className="font-display font-light text-3xl sm:text-4xl lg:text-5xl text-foreground tracking-tight">
                  Checkout
                </h1>
                <p className="text-muted-foreground">Send your order to the studio. We’ll confirm delivery and payment with you directly.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 xl:gap-20 items-start">
              {/* Summary: first on mobile (collapsed), right + sticky on desktop */}
              <div className="order-first lg:order-last lg:col-span-5 xl:col-span-4 lg:sticky lg:top-28">
                <CheckoutSummary items={lines} totalItems={totalItems} total={hasUnavailable ? "Review your bag" : subtotal} />
              </div>

              {/* Form */}
              <form
                onSubmit={handleSubmit}
                noValidate
                aria-label="Checkout details"
                className="order-last lg:order-first lg:col-span-7 xl:col-span-8 flex flex-col gap-10 sm:gap-12"
              >
                {showValidationBanner && errorCount > 0 && (
                  <AlertBanner>
                    <span>
                      {errorCount === 1
                        ? "Please check the highlighted field and try again."
                        : `Please check the ${errorCount} highlighted fields and try again.`}
                    </span>
                  </AlertBanner>
                )}

                {/* 01 — Contact */}
                <section
                  className="flex flex-col gap-5 border-b border-border pb-10"
                  aria-labelledby="checkout-contact-heading"
                >
                  <SectionHeader
                    id="checkout-contact-heading"
                    title="Your details"
                    description="Where we can reach you about your order."
                  />

                  <div className="flex flex-col gap-4 sm:gap-5 pt-1">
                    <Input
                      label="Full name"
                      autoComplete="name"
                      required
                      {...fieldProps("fullName")}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                      <Input
                        type="email"
                        label="Email"
                        autoComplete="email"
                        inputMode="email"
                        required
                        {...fieldProps("email")}
                      />
                      <Input
                        type="tel"
                        label="Phone"
                        autoComplete="tel"
                        inputMode="tel"
                        required
                        {...fieldProps("phone")}
                      />
                    </div>
                  </div>
                </section>

                {/* 02 — Delivery */}
                <section
                  className="flex flex-col gap-5 border-b border-border pb-10"
                  aria-labelledby="checkout-delivery-heading"
                >
                  <SectionHeader
                    id="checkout-delivery-heading"
                    title="Delivery address"
                    description="Where your order should be sent."
                  />

                  <div className="flex flex-col gap-4 sm:gap-5 pt-1">
                    <Input
                      label="Country"
                      autoComplete="country-name"
                      required
                      {...fieldProps("country")}
                    />
                    <Input
                      label="Street address"
                      placeholder="House number and street name"
                      autoComplete="address-line1"
                      required
                      {...fieldProps("addressLine1")}
                    />
                    <Input
                      label="Apartment or unit (optional)"
                      autoComplete="address-line2"
                      {...fieldProps("addressLine2")}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                      <Input
                        label="City"
                        autoComplete="address-level2"
                        required
                        {...fieldProps("city")}
                      />
                      <Input
                        label="Province or region (optional)"
                        autoComplete="address-level1"
                        {...fieldProps("region")}
                      />
                      <Input
                        label="Postal code (optional)"
                        autoComplete="postal-code"
                        {...fieldProps("postalCode")}
                      />
                    </div>
                    <Textarea
                      label="Delivery notes (optional)"
                      rows={3}
                      placeholder="Anything that helps with delivery, such as a landmark or building access."
                      {...fieldProps("deliveryNotes")}
                    />
                  </div>
                </section>

                {/* 03 — Payment & total */}
                <section className="flex flex-col gap-6" aria-labelledby="checkout-payment-heading">
                  <SectionHeader
                    id="checkout-payment-heading"
                    title="What happens next"
                    description="The studio will contact you using the details above to confirm your order. Payment is arranged after confirmation."
                  />

                  <div className="flex flex-col gap-4">
                    {hasUnavailable && <AlertBanner>Remove unavailable items from your bag before sending your request.</AlertBanner>}
                    {submitError && (
                      <AlertBanner>
                        <p>{submitError}</p>
                        {submitDetails.length > 0 && <ul className="list-disc pl-4">{submitDetails.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>}
                      </AlertBanner>
                    )}

                    <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4">
                      <Link
                        href="/cart"
                        className="inline-flex items-center justify-center sm:justify-start gap-1.5 min-h-[44px] text-xs uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
                      >
                        <span>Return to bag</span>
                      </Link>

                      <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        isLoading={isSubmitting}
                        disabled={hasUnavailable}
                        className="w-full sm:w-auto sm:px-12 min-h-[50px] text-xs uppercase tracking-[0.18em]"
                      >
                        {isSubmitting ? "Sending request…" : "Send order request"}
                      </Button>
                    </div>
                  </div>
                </section>
              </form>
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}
