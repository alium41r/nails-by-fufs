/** Re-exported from the shared module so admin and storefront agree on one journey. */
export {
  ORDER_STATUS_LABELS,
  ORDER_PRIMARY_ACTION,
  OPEN_ORDER_STATUSES,
  NEW_ORDER_STATUSES,
  ACTIVE_ORDER_STATUSES,
  EARNED_ORDER_STATUSES,
  canMoveOrder,
  getOrderStatusOptions,
  isOrderStatus,
  type OrderStatus,
} from "@/lib/order-status";
