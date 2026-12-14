import { MARKET } from "@/config/market";
import { PAYMENT_LABEL, type LocalOrder, type Progress } from "./local-orders";

/**
 * What a receipt says, from the order as recorded (HUG_CHOICE_DESIGN_CONSTITUTION.md section 14: one
 * receipt, everywhere). The receipt page, the signed order link, the account order page and the
 * receipt email all read this, so they can never disagree.
 */
export type ReceiptRow = { label: string; cents: bigint; free?: boolean };

export type ReceiptSummary = {
  /** Receipt number once money has been taken (paid or refunded); orders still awaiting payment have none. */
  receiptNo: string | null;
  rows: ReceiptRow[];
  totalLabel: string;
  total: bigint;
  payment: string;
  status: string;
};

export const PAYMENT_STATE_LABEL: Record<Progress["payment"], string> = {
  paid: "Paid", due: "Due on delivery", awaiting: "Awaiting payment", refunded: "Refunded", "not-charged": "Not charged",
};

export function receiptSummary(order: LocalOrder, paymentState: Progress["payment"]): ReceiptSummary {
  const us = MARKET.id === "us";
  const shipping = BigInt(order.deliveryPesewas);
  const rows: ReceiptRow[] = [
    { label: "Subtotal", cents: BigInt(order.subtotalPesewas) },
    { label: us ? "Shipping" : "Delivery", cents: shipping, free: shipping === 0n },
  ];
  if (us || order.taxPesewas) rows.push({ label: "Sales tax", cents: BigInt(order.taxPesewas ?? 0) });
  if (order.recyclingFeePesewas) rows.push({ label: "California e-waste fee", cents: BigInt(order.recyclingFeePesewas) });
  const method = `${PAYMENT_LABEL[order.payment.method]}${order.db?.provider === "stripe" ? " via Stripe" : ""}${order.payment.method === "card" && order.payment.account ? ` · ${order.payment.account}` : ""}${order.payment.network ? ` · ${order.payment.network}` : ""}`;
  return {
    receiptNo: paymentState === "paid" || paymentState === "refunded" ? `R-${order.number}` : null,
    rows,
    totalLabel: paymentState === "paid" ? "Total paid" : "Total",
    total: BigInt(order.totalPesewas),
    payment: method,
    status: PAYMENT_STATE_LABEL[paymentState],
  };
}
