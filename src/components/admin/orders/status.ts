import type { StatusTone } from "@/components/admin/ui/primitives";
import { CUSTOM_ORDER_STATUS_LABELS, isCustomOrderStatus } from "@/lib/admin/lifecycle";
import { ORDER_STATUS_LABELS, isOrderStatus } from "@/lib/order-status";

export function orderStatusLabel(status: string): string {
  return isOrderStatus(status) ? ORDER_STATUS_LABELS[status] : status;
}

export function orderStatusTone(status: string): StatusTone {
  switch (status) {
    case "requested":
    case "pending_payment":
      return "attention";
    case "confirmed":
    case "in_progress":
    case "shipped":
      return "accent";
    case "completed":
      return "positive";
    default:
      return "neutral";
  }
}

export function customStatusLabel(status: string): string {
  return isCustomOrderStatus(status) ? CUSTOM_ORDER_STATUS_LABELS[status] : status;
}

export function customStatusTone(status: string): StatusTone {
  if (status === "pending_review") return "attention";
  if (status === "in_review") return "accent";
  if (status === "accepted") return "positive";
  return "neutral";
}
