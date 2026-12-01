/**
 * Contact and delivery fields shared by checkout and order validation.
 *
 * The checkout page shows only what the studio needs to deliver in Pakistan:
 * name, WhatsApp/phone, email, city and one address line (plus optional extras).
 * Country is sent as "Pakistan" unless the customer says otherwise; region and
 * postal code are no longer asked for and are sent empty. The full shape is kept
 * so the server contract and the database columns stay unchanged.
 */

export const DEFAULT_COUNTRY = "Pakistan";

export interface CheckoutFormState {
  // Contact
  fullName: string;
  email: string;
  phone: string;
  // Delivery
  country: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  region: string;
  postalCode: string;
  deliveryNotes: string;
}

export type CheckoutFieldName = keyof CheckoutFormState;
export type CheckoutErrors = Partial<Record<CheckoutFieldName, string>>;

export const INITIAL_CHECKOUT_STATE: CheckoutFormState = {
  fullName: "",
  email: "",
  phone: "",
  country: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  region: "",
  postalCode: "",
  deliveryNotes: "",
};

/** Top-to-bottom order of the fields on the page; used to focus the first error. */
export const CHECKOUT_FIELD_ORDER: CheckoutFieldName[] = [
  "fullName",
  "phone",
  "email",
  "city",
  "addressLine1",
  "addressLine2",
  "country",
  "deliveryNotes",
  "region",
  "postalCode",
];

/** DOM id for each field, so errors can move focus to the right control. */
export const checkoutFieldId = (field: CheckoutFieldName) => `checkout-${field}`;

/** Maximum lengths, mirrored as `maxLength` on the inputs. */
export const CHECKOUT_FIELD_LIMITS: Record<CheckoutFieldName, number> = {
  fullName: 100,
  email: 254,
  phone: 24,
  country: 80,
  addressLine1: 150,
  addressLine2: 150,
  city: 80,
  region: 80,
  postalCode: 20,
  deliveryNotes: 500,
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS_PATTERN = /^[+()\d\s.-]+$/;

/** Returns an error message for one field, or `undefined` when it is valid. */
export function validateCheckoutField(
  field: CheckoutFieldName,
  rawValue: string,
): string | undefined {
  const value = rawValue.trim();

  switch (field) {
    case "fullName":
      if (!value) return "Please enter your full name";
      return undefined;

    case "email":
      if (!value) return "Please enter your email so we can send your confirmation";
      if (!EMAIL_PATTERN.test(value)) return "Please enter a valid email address";
      return undefined;

    case "phone": {
      if (!value) return "Please enter your WhatsApp or phone number";
      const digits = value.replace(/\D/g, "");
      if (!PHONE_CHARS_PATTERN.test(value) || digits.length < 7 || digits.length > 15) {
        return "Please check this number — for example 0300 1234567";
      }
      return undefined;
    }

    case "country":
      if (!value) return "Please enter your country";
      return undefined;

    case "addressLine1":
      if (!value) return "Please enter your address";
      return undefined;

    case "city":
      if (!value) return "Please enter your city";
      return undefined;

    // Optional: addressLine2, region, postalCode, deliveryNotes.
    default:
      return undefined;
  }
}

/** Validates the whole form. An empty object means the form is valid. */
export function validateCheckoutForm(state: CheckoutFormState): CheckoutErrors {
  const errors: CheckoutErrors = {};

  for (const field of CHECKOUT_FIELD_ORDER) {
    const message = validateCheckoutField(field, state[field]);
    if (message) errors[field] = message;
  }

  return errors;
}

/** Trims every value; call this on the payload just before it is submitted. */
export function trimCheckoutForm(state: CheckoutFormState): CheckoutFormState {
  const entries = CHECKOUT_FIELD_ORDER.map((field) => [field, state[field].trim()] as const);
  return Object.fromEntries(entries) as unknown as CheckoutFormState;
}

/* -------------------------------------------------------------------------- */
/* Remembered details                                                          */
/* -------------------------------------------------------------------------- */

/** The fields remembered on this device after a successful order (never notes). */
export const REMEMBERED_CHECKOUT_FIELDS = [
  "fullName",
  "phone",
  "email",
  "city",
  "addressLine1",
  "addressLine2",
  "country",
] as const satisfies readonly CheckoutFieldName[];

export type RememberedCheckoutDetails = Pick<CheckoutFormState, (typeof REMEMBERED_CHECKOUT_FIELDS)[number]>;

/**
 * Reads remembered details from untrusted storage. Returns null unless every
 * required field is present and valid, so a half-saved or tampered value never
 * pre-fills the form with junk.
 */
export function parseRememberedDetails(raw: unknown): RememberedCheckoutDetails | null {
  if (!raw || typeof raw !== "object") return null;
  const input = raw as Record<string, unknown>;
  const details = {} as RememberedCheckoutDetails;
  for (const field of REMEMBERED_CHECKOUT_FIELDS) {
    const value = input[field];
    const text = typeof value === "string" ? value.trim() : "";
    if (text.length > CHECKOUT_FIELD_LIMITS[field]) return null;
    details[field] = text;
  }
  if (!details.country) details.country = DEFAULT_COUNTRY;
  for (const field of REMEMBERED_CHECKOUT_FIELDS) {
    if (validateCheckoutField(field, details[field])) return null;
  }
  return details;
}
