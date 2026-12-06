/** Order states as stored (orders_status_check) and their customer-facing labels. */
export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const CUSTOMER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Awaiting payment",
  confirmed: "Order confirmed",
  processing: "Being prepared",
  shipped: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const ADMIN_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export type StatusTone = "neutral" | "navy" | "success" | "warning" | "danger";
export const STATUS_TONE: Record<OrderStatus, StatusTone> = {
  pending: "warning",
  confirmed: "navy",
  processing: "navy",
  shipped: "navy",
  delivered: "success",
  cancelled: "danger",
};

export function asOrderStatus(s: string | null | undefined): OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(s ?? "") ? (s as OrderStatus) : "pending";
}
