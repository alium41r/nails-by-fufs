export const ORDER_STATUS_LABELS = {
  requested: "New",
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
} as const;

type OrderStatus = keyof typeof ORDER_STATUS_LABELS;

const NEXT_STATUS: Record<OrderStatus, readonly OrderStatus[]> = {
  requested: ["confirmed", "cancelled"],
  pending_payment: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export function isOrderStatus(status: unknown): status is OrderStatus {
  return typeof status === "string" && Object.hasOwn(ORDER_STATUS_LABELS, status);
}

export function getOrderStatusOptions(status: OrderStatus): readonly OrderStatus[] {
  return [status, ...NEXT_STATUS[status]];
}
