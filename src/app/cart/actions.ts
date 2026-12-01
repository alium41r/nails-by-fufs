"use server";

import { parseFitProfile } from "@/lib/fit-profile";
import { createOrderFromCart, type CreateOrderResult } from "@/lib/order-server";
import { isValidOrderToken, validateCheckoutContact } from "@/lib/order-validation";
import { getPrisma } from "@/lib/prisma/db";
import { guardRateLimit } from "@/lib/security/rate-limit-guard";

/**
 * Places an order from the cart.
 *
 * The studio follows up using the supplied contact and delivery details.
 * Prices, currency and totals are computed from the catalogue.
 */

export type PlaceOrderResult = CreateOrderResult;

export async function placeOrder(raw: unknown): Promise<PlaceOrderResult> {
  const limit = await guardRateLimit("orderPlacement");
  if (!limit.allowed) {
    // "unavailable" is the established code for "try again shortly"; narrowing it
    // further would add a cart UI branch the checkout flow does not have yet.
    return { ok: false, code: "unavailable", message: limit.message };
  }

  const input = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const orderToken = input.orderToken;

  if (!isValidOrderToken(orderToken)) {
    return {
      ok: false,
      code: "invalid_input",
      message: "This order could not be identified. Please reload the page and try again.",
    };
  }

  const contact = validateCheckoutContact(input.contact);
  if (!contact.ok) {
    return {
      ok: false,
      code: "invalid_input",
      message: "Please check your contact and delivery details.",
      fieldErrors: contact.fieldErrors,
    };
  }

  // The saved fit is a helpful extra, never a reason to refuse an order: an
  // invalid or tampered value is simply dropped.
  const fitProfile = parseFitProfile(input.fitProfile);

  try {
    // One transaction, so an order never exists without its items.
    return await getPrisma().$transaction((tx) =>
      createOrderFromCart(tx, input.items, orderToken, contact.contact, fitProfile),
    );
  } catch {
    return {
      ok: false,
      code: "server_error",
      message: "We could not place your order just now. Your bag is unchanged — please try again.",
    };
  }
}
