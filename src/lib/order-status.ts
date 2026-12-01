/**
 * The one description of an order's journey, shared by the studio's screens and
 * the customer's tracking page.
 *
 *   requested → confirmed → in_progress → shipped → completed
 *                    ↘ cancelled (from any open step)
 *
 * `pending_payment` is a legacy value: it is still legal in the database and is
 * treated exactly like `requested`, but nothing moves an order into it.
 */

export const ORDER_STATUSES = [
  "requested",
  "pending_payment",
  "confirmed",
  "in_progress",
  "shipped",
  "completed",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** What the studio sees. Short, plain words. */
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  requested: "New",
  pending_payment: "New",
  confirmed: "Confirmed",
  in_progress: "Being made",
  shipped: "Shipped",
  completed: "Delivered",
  cancelled: "Cancelled",
};

/** What the customer sees on the tracking page. */
export const ORDER_STATUS_CUSTOMER: Record<OrderStatus, { title: string; detail: string }> = {
  requested: {
    title: "Order received",
    detail: "Fufs has your order and will message you to confirm the details and payment.",
  },
  pending_payment: {
    title: "Order received",
    detail: "Fufs has your order and will message you to confirm the details and payment.",
  },
  confirmed: {
    title: "Confirmed",
    detail: "Your order is confirmed. Your set will be made by hand once payment is arranged.",
  },
  in_progress: {
    title: "Being made",
    detail: "Your set is being painted and finished by hand in the studio.",
  },
  shipped: {
    title: "On its way",
    detail: "Your set has left the studio and is with the courier.",
  },
  completed: {
    title: "Delivered",
    detail: "Your order is complete. We hope you love your new set.",
  },
  cancelled: {
    title: "Cancelled",
    detail: "This order was cancelled. Message the studio if this is unexpected.",
  },
};

/** The steps drawn on a progress line, in order. */
export const ORDER_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "requested", label: "Received" },
  { status: "confirmed", label: "Confirmed" },
  { status: "in_progress", label: "Being made" },
  { status: "shipped", label: "Shipped" },
  { status: "completed", label: "Delivered" },
];

const STEP_INDEX: Record<OrderStatus, number> = {
  requested: 0,
  pending_payment: 0,
  confirmed: 1,
  in_progress: 2,
  shipped: 3,
  completed: 4,
  cancelled: -1,
};

/** 0-based position on the progress line, or -1 for a cancelled order. */
export function orderStepIndex(status: OrderStatus): number {
  return STEP_INDEX[status];
}

const NEXT_STATUS: Record<OrderStatus, readonly OrderStatus[]> = {
  requested: ["confirmed", "cancelled"],
  pending_payment: ["confirmed", "cancelled"],
  confirmed: ["in_progress", "shipped", "completed", "cancelled"],
  in_progress: ["shipped", "completed", "cancelled"],
  shipped: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

/**
 * The one obvious next move for an order, used for the big button on the
 * studio's screens. Null when the order is finished.
 */
export const ORDER_PRIMARY_ACTION: Record<OrderStatus, { to: OrderStatus; label: string } | null> = {
  requested: { to: "confirmed", label: "Confirm order" },
  pending_payment: { to: "confirmed", label: "Confirm order" },
  confirmed: { to: "in_progress", label: "Start making" },
  in_progress: { to: "shipped", label: "Mark as shipped" },
  shipped: { to: "completed", label: "Mark as delivered" },
  completed: null,
  cancelled: null,
};

/** Orders that still need the studio's attention, in any form. */
export const OPEN_ORDER_STATUSES: readonly OrderStatus[] = [
  "requested",
  "pending_payment",
  "confirmed",
  "in_progress",
  "shipped",
];

/** Orders that need a first reply. */
export const NEW_ORDER_STATUSES: readonly OrderStatus[] = ["requested", "pending_payment"];

/** Orders the studio is making or sending. */
export const ACTIVE_ORDER_STATUSES: readonly OrderStatus[] = ["confirmed", "in_progress", "shipped"];

/** Orders that count as earned money for the studio's summary. */
export const EARNED_ORDER_STATUSES: readonly OrderStatus[] = ["confirmed", "in_progress", "shipped", "completed"];

export function isOrderStatus(status: unknown): status is OrderStatus {
  return typeof status === "string" && (ORDER_STATUSES as readonly string[]).includes(status);
}

/** The current status followed by every status it may move to. */
export function getOrderStatusOptions(status: OrderStatus): readonly OrderStatus[] {
  return [status, ...NEXT_STATUS[status]];
}

export function canMoveOrder(from: OrderStatus, to: OrderStatus): boolean {
  return NEXT_STATUS[from].includes(to);
}
