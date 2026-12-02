"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, MapPin, Ruler, ShoppingBag } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { CheckoutSummary } from "@/components/checkout/CheckoutSummary";
import { NextSteps } from "@/components/submission/NextSteps";
import { useCart } from "@/providers/CartProvider";
import { placeOrder } from "@/app/cart/actions";
import { describeCart, type CartCatalogue } from "@/lib/cart-view";
import { formatPrice } from "@/lib/currency";
import { SIZE_LABELS } from "@/lib/fit-profile";
import { useFitProfile } from "@/lib/use-fit-profile";
import { orderPlacedMessage, orderSummaryLine } from "@/lib/tracking";
import { shortReference } from "@/lib/whatsapp";
import {
  CHECKOUT_FIELD_LIMITS,
  CHECKOUT_FIELD_ORDER,
  DEFAULT_COUNTRY,
  INITIAL_CHECKOUT_STATE,
  REMEMBERED_CHECKOUT_FIELDS,
  checkoutFieldId,
  parseRememberedDetails,
  trimCheckoutForm,
  validateCheckoutField,
  validateCheckoutForm,
  type CheckoutErrors,
  type CheckoutFieldName,
  type CheckoutFormState,
  type RememberedCheckoutDetails,
} from "@/data/checkout";
import { PageText } from "@/components/studio/InlineEdit";

/* -------------------------------------------------------------------------- */
/* Remembered details (this device only)                                       */
/* -------------------------------------------------------------------------- */

const DETAILS_KEY = "nails-by-fufs-checkout-details";

function loadRememberedDetails(): RememberedCheckoutDetails | null {
  try {
    const raw = window.localStorage.getItem(DETAILS_KEY);
    return raw ? parseRememberedDetails(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function saveRememberedDetails(contact: CheckoutFormState) {
  const details = Object.fromEntries(REMEMBERED_CHECKOUT_FIELDS.map((field) => [field, contact[field]]));
  try {
    window.localStorage.setItem(DETAILS_KEY, JSON.stringify(details));
  } catch {
    // Storage unavailable: the customer simply types their details next time.
  }
}

function clearRememberedDetails() {
  try {
    window.localStorage.removeItem(DETAILS_KEY);
  } catch {
    // ignore
  }
}

/* -------------------------------------------------------------------------- */

interface Receipt {
  orderId: string;
  token: string;
  totalMinor: number | null;
  totalQuantity: number;
  name: string;
  phone: string;
  lines: { id: string; name: string; sizeLabel: string; length: string; quantity: number }[];
}

function AlertBanner({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-2.5 rounded-xl bg-danger-subtle px-4 py-3 text-sm text-danger">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="skeleton-in flex flex-col gap-8" role="status" aria-busy="true">
      <span className="sr-only">Loading checkout</span>
      <div className="flex flex-col gap-3" aria-hidden="true">
        <div className="skeleton h-3 w-20 rounded-full" />
        <div className="skeleton h-10 w-72 max-w-full rounded-2xl sm:h-12" />
        <div className="skeleton h-4 w-96 max-w-full rounded-full" />
      </div>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12" aria-hidden="true">
        <div className="skeleton h-56 rounded-[1.25rem] lg:order-last lg:col-span-5" />
        <div className="flex flex-col gap-5 lg:col-span-7">
          {[0, 1, 2, 3].map((field) => (
            <div key={field} className="flex flex-col gap-2">
              <div className="skeleton h-3.5 w-28 rounded-full" />
              <div className="skeleton h-12 rounded-xl" />
            </div>
          ))}
          <div className="skeleton h-[52px] rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function CheckoutContent({ catalogue, whatsapp }: { catalogue: CartCatalogue; whatsapp: string }) {
  const { items, hydrated } = useCart();
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  return (
    <div className="bg-background py-10 sm:py-14">
      <Container size="default">
        {!hydrated ? (
          <CheckoutSkeleton />
        ) : receipt ? (
          <OrderPlaced receipt={receipt} whatsapp={whatsapp} />
        ) : items.length === 0 ? (
          <div className="mx-auto flex max-w-md animate-rise flex-col items-center gap-6 py-10 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-accent-subtle text-accent">
              <ShoppingBag className="size-7" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-2">
              <h1 className="font-display text-4xl font-light tracking-tight text-foreground"><PageText id="checkout.empty.title" label="Title">Your bag is empty</PageText></h1>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base"><PageText id="checkout.empty.text" label="Text">
                Add a set to your bag, then come back to send your order.
              </PageText></p>
            </div>
            <Button href="/shop" size="lg"><PageText id="checkout.empty.button" label="Button">Browse sets</PageText></Button>
          </div>
        ) : (
          <CheckoutForm
            catalogue={catalogue}
            onPlaced={(next) => {
              setReceipt(next);
              window.scrollTo({ top: 0, behavior: "instant" });
            }}
          />
        )}
      </Container>
    </div>
  );
}

function OrderPlaced({ receipt, whatsapp }: { receipt: Receipt; whatsapp: string }) {
  const reference = shortReference(receipt.orderId);
  return (
    <NextSteps
      kind="order"
      token={receipt.token}
      reference={reference}
      summary={orderSummaryLine(receipt.totalQuantity, receipt.totalMinor)}
      title="Order request sent"
      message={
        <>
          Fufs will message you on WhatsApp at <strong className="text-foreground">{receipt.phone}</strong> to confirm
          your order. Payment is arranged after she confirms — nothing has been charged.
        </>
      }
      whatsapp={whatsapp}
      whatsappMessage={orderPlacedMessage({
        reference,
        quantity: receipt.totalQuantity,
        totalMinor: receipt.totalMinor,
        name: receipt.name,
      })}
    >
      <div className="w-full rounded-xl border border-border px-4 py-3">
        <ul className="flex flex-col gap-1.5 text-sm">
          {receipt.lines.map((line) => (
            <li key={line.id} className="flex justify-between gap-3">
              <span className="min-w-0 truncate text-foreground">{line.name}</span>
              <span className="shrink-0 text-muted-foreground">
                {line.sizeLabel} · {line.length}
                {line.quantity > 1 ? ` · ×${line.quantity}` : ""}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between gap-3 border-t border-border pt-3 text-sm">
          <span className="text-muted-foreground">Total for your sets</span>
          <span className="font-semibold text-foreground">
            {receipt.totalMinor === null ? "Fufs will confirm the price" : formatPrice(receipt.totalMinor)}
          </span>
        </div>
      </div>
    </NextSteps>
  );
}

function CheckoutForm({
  catalogue,
  onPlaced,
}: {
  catalogue: CartCatalogue;
  onPlaced: (receipt: Receipt) => void;
}) {
  const { items, removeOrderedItems } = useCart();
  const { profile } = useFitProfile();
  const { lines, subtotal, hasUnavailable } = describeCart(items, catalogue);

  // Mounted only after the bag has hydrated, so reading storage here is safe.
  const [remembered, setRemembered] = useState<RememberedCheckoutDetails | null>(loadRememberedDetails);
  const [editing, setEditing] = useState(() => remembered === null);
  const [formData, setFormData] = useState<CheckoutFormState>(() => ({
    ...INITIAL_CHECKOUT_STATE,
    country: DEFAULT_COUNTRY,
    ...(remembered ?? {}),
  }));
  const [abroad, setAbroad] = useState(() => formData.country.trim().toLowerCase() !== DEFAULT_COUNTRY.toLowerCase());
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitDetails, setSubmitDetails] = useState<string[]>([]);
  const submissionRef = useRef<{ token: string; contents: string } | null>(null);
  const postingRef = useRef(false);

  // A field can only take focus once it is rendered and enabled, so focus is
  // requested here and applied after the next render.
  const [pendingFocus, setPendingFocus] = useState<CheckoutFieldName | null>(null);
  useEffect(() => {
    if (!pendingFocus || isSubmitting) return;
    document.getElementById(checkoutFieldId(pendingFocus))?.focus();
  }, [pendingFocus, isSubmitting]);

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

  // Format errors appear when a filled field is left; "required" waits for submit.
  const handleBlur = (field: CheckoutFieldName) => {
    if (!formData[field].trim()) return;
    const message = validateCheckoutField(field, formData[field]);
    if (message) setErrors((prev) => ({ ...prev, [field]: message }));
  };

  const showErrors = (fieldErrors: CheckoutErrors) => {
    setErrors(fieldErrors);
    const first = CHECKOUT_FIELD_ORDER.find((field) => fieldErrors[field]) ?? null;
    if (first) {
      setEditing(true);
      if (first === "country") setAbroad(true);
      setPendingFocus(first);
    }
  };

  const setDeliveringAbroad = (next: boolean) => {
    setAbroad(next);
    handleChange("country", next ? "" : DEFAULT_COUNTRY);
    if (next) setPendingFocus("country");
  };

  const clearDetails = () => {
    clearRememberedDetails();
    setRemembered(null);
    setEditing(true);
    setAbroad(false);
    setErrors({});
    setFormData((prev) => ({ ...INITIAL_CHECKOUT_STATE, country: DEFAULT_COUNTRY, deliveryNotes: prev.deliveryNotes }));
    setPendingFocus("fullName");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (postingRef.current || items.length === 0 || hasUnavailable) return;

    const prepared: CheckoutFormState = {
      ...formData,
      country: abroad ? formData.country : DEFAULT_COUNTRY,
      region: "",
      postalCode: "",
    };
    setSubmitError(null);
    setSubmitDetails([]);
    setPendingFocus(null);

    const validationErrors = validateCheckoutForm(prepared);
    if (Object.keys(validationErrors).length > 0) {
      showErrors(validationErrors);
      return;
    }
    setErrors({});

    postingRef.current = true;
    setIsSubmitting(true);

    try {
      const contact = trimCheckoutForm(prepared);
      const orderItems = items.map(({ productId, size, length, quantity }) => ({ productId, size, length, quantity }));
      const contents = JSON.stringify({ orderItems, contact, fit: profile?.widths ?? null });
      // Same bag + same details = same token, so a retry can never place a second order.
      if (submissionRef.current?.contents !== contents) {
        submissionRef.current = { token: crypto.randomUUID(), contents };
      }
      const token = submissionRef.current.token;
      const result = await placeOrder({ orderToken: token, items: orderItems, contact, fitProfile: profile });

      if (result.ok) {
        saveRememberedDetails(contact);
        const ordered = [...items];
        onPlaced({
          orderId: result.order.orderId,
          token,
          totalMinor: result.order.totalMinor,
          totalQuantity: result.order.totalQuantity,
          name: contact.fullName,
          phone: contact.phone,
          lines: lines.map(({ id, name, sizeLabel, length, quantity }) => ({ id, name, sizeLabel, length, quantity })),
        });
        removeOrderedItems(ordered);
        return;
      }

      setSubmitError(result.message);
      setSubmitDetails(result.details ?? []);
      if (result.fieldErrors) showErrors(result.fieldErrors);
    } catch {
      setSubmitError("We couldn't send your order just now. Your bag is safe — please try again.");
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
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      handleChange(field, event.target.value),
    onBlur: () => handleBlur(field),
  });

  const errorCount = Object.keys(errors).length;
  const showSummaryCard = remembered !== null && !editing;

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
      <div className="flex flex-col gap-1.5 lg:col-span-12">
        <span className="eyebrow text-accent"><PageText id="checkout.eyebrow" label="Eyebrow">Checkout</PageText></span>
        <h1 className="font-display text-4xl font-light tracking-tight text-balance text-foreground sm:text-5xl">
          {showSummaryCard ? `Welcome back, ${remembered.fullName.split(/\s+/)[0]}` : "Where should we send it?"}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base"><PageText id="checkout.intro" label="Intro">
          No account and no payment now — Fufs confirms first, then arranges payment with you.
        </PageText></p>
      </div>

      <div className="lg:sticky lg:top-28 lg:order-last lg:col-span-5">
        <CheckoutSummary items={lines} total={hasUnavailable ? "—" : subtotal} />
        {profile && (
          <p className="mt-3 flex items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground">
            <Ruler className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />
            Your saved measurements (size {SIZE_LABELS[profile.recommended]}) are sent with this order so Fufs can
            check the fit.
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate aria-label="Delivery details" className="flex flex-col gap-6 lg:col-span-7">
        {errorCount > 1 && !submitError && (
          <AlertBanner>Please check the {errorCount} highlighted fields.</AlertBanner>
        )}

        {showSummaryCard ? (
          <section aria-labelledby="checkout-saved-heading" className="card flex flex-col gap-4 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-subtle text-accent">
                <MapPin className="size-4" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5 text-sm">
                <h2 id="checkout-saved-heading" className="font-semibold text-foreground">
                  {formData.fullName}
                </h2>
                <p className="text-muted-foreground">{formData.phone}</p>
                <p className="break-all text-muted-foreground">{formData.email}</p>
                <p className="text-muted-foreground">
                  {[formData.addressLine1, formData.addressLine2, formData.city].filter(Boolean).join(", ")}
                  {abroad && formData.country ? `, ${formData.country}` : ""}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border pt-3 text-sm">
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setPendingFocus("fullName");
                }}
                className="min-h-11 font-medium text-foreground underline-offset-4 hover:text-accent hover:underline"
              >
                Change details
              </button>
              <button
                type="button"
                onClick={clearDetails}
                className="min-h-11 text-muted-foreground underline-offset-4 hover:text-accent hover:underline"
              >
                Not you? Clear
              </button>
            </div>
          </section>
        ) : (
          <section aria-labelledby="checkout-details-heading" className="flex flex-col gap-4">
            <h2 id="checkout-details-heading" className="sr-only">
              Your details
            </h2>
            <Input label="Full name" autoComplete="name" required {...fieldProps("fullName")} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                type="tel"
                label="WhatsApp number"
                autoComplete="tel"
                inputMode="tel"
                placeholder="0300 1234567"
                helperText="Fufs confirms your order here."
                required
                {...fieldProps("phone")}
              />
              <Input
                type="email"
                label="Email"
                autoComplete="email"
                inputMode="email"
                helperText="For your order confirmation."
                required
                {...fieldProps("email")}
              />
            </div>
            <Input label="City" autoComplete="address-level2" placeholder="Lahore" required {...fieldProps("city")} />
            <Input
              label="Address"
              autoComplete="address-line1"
              placeholder="House number and street"
              required
              {...fieldProps("addressLine1")}
            />
            <Input
              label="Apartment, area or landmark (optional)"
              autoComplete="address-line2"
              placeholder="e.g. DHA Phase 5, near the park"
              {...fieldProps("addressLine2")}
            />
            {abroad ? (
              <div className="flex flex-col gap-2">
                <Input label="Country" autoComplete="country-name" required {...fieldProps("country")} />
                <button
                  type="button"
                  onClick={() => setDeliveringAbroad(false)}
                  className="self-start text-sm text-muted-foreground underline-offset-4 hover:text-accent hover:underline"
                >
                  Deliver in Pakistan instead
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setDeliveringAbroad(true)}
                className="min-h-11 self-start text-sm text-muted-foreground underline-offset-4 hover:text-accent hover:underline"
              >
                Delivering outside Pakistan?
              </button>
            )}
            {remembered && (
              <button
                type="button"
                onClick={clearDetails}
                className="min-h-11 self-start text-sm text-muted-foreground underline-offset-4 hover:text-accent hover:underline"
              >
                Not you? Clear saved details
              </button>
            )}
          </section>
        )}

        <Textarea
          label="Notes for Fufs (optional)"
          rows={2}
          placeholder="Anything about your set or delivery"
          {...fieldProps("deliveryNotes")}
        />

        <div className="flex flex-col gap-4">
          {hasUnavailable && <AlertBanner>One set is no longer available. Please remove it from your bag.</AlertBanner>}
          {submitError && (
            <AlertBanner>
              <p>{submitError}</p>
              {submitDetails.length > 0 && (
                <ul className="list-disc pl-4">
                  {submitDetails.map((detail, index) => (
                    <li key={`${detail}-${index}`}>{detail}</li>
                  ))}
                </ul>
              )}
            </AlertBanner>
          )}

          <Button type="submit" size="lg" fullWidth isLoading={isSubmitting} disabled={hasUnavailable}>
            {isSubmitting ? "Sending…" : "Place order request"}
          </Button>
          <p className="text-center text-sm leading-relaxed text-muted-foreground"><PageText id="checkout.note" label="Note">
            You won&apos;t pay anything now. Fufs will message you to confirm, then share how to pay.
          </PageText></p>
          <Link href="/cart" className="text-center text-sm text-muted-foreground hover:text-accent"><PageText id="checkout.back" label="Link">
            Back to bag
          </PageText></Link>
        </div>
      </form>
    </div>
  );
}
