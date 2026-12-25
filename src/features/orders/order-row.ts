import { tvInches } from "@/config/us-policies";
import type { LocalOrder, PaymentMethod } from "./local-orders";
import { asOrderStatus } from "./status";

/**
 * One order as read from the database (customer session under RLS, or the store's server for a
 * signed receipt link) and its customer-facing shape. Shared by the browser and the server.
 */
export const displayNumber = (n: number) => `ES${String(n).padStart(6, "0")}`;

export const ORDER_SELECT = "id, order_number, created_at, status, delivery_address, subtotal_pesewas, delivery_fee_pesewas, tax_pesewas, recycling_fee_pesewas, total_pesewas, tracking_number, carrier, order_items(variant_id, product_name, variant_name, unit_price_pesewas, quantity, product_variants(attributes, products(slug, categories(slug)))), order_events(status, description, created_at), payment_transactions(payment_method, provider, status, provider_reference, transaction_type)";

export type OrderRow = {
  id: string; order_number: number; created_at: string; status: string; delivery_address: unknown;
  subtotal_pesewas: number; delivery_fee_pesewas: number; tax_pesewas: number; recycling_fee_pesewas: number; total_pesewas: number | null;
  order_items: { variant_id: string; product_name: string; variant_name: string; unit_price_pesewas: number; quantity: number; product_variants: { attributes: unknown; products: { slug: string; categories: { slug: string } | null } | null } | null }[];
  tracking_number: string | null;
  carrier: string | null;
  order_events: { status: string; description: string | null; created_at: string }[];
  payment_transactions: { payment_method: string; provider: string; status: string; provider_reference: string | null; transaction_type: string }[];
};

export function toOrder(r: OrderRow): LocalOrder {
  const a = (r.delivery_address ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof a[k] === "string" ? (a[k] as string) : undefined);
  const num = (k: string) => (typeof a[k] === "number" ? (a[k] as number) : undefined);
  const pay = r.payment_transactions.find((p) => p.transaction_type === "payment");
  const cancelled = r.order_events.find((e) => e.status === "cancelled");
  return {
    id: r.id,
    number: displayNumber(r.order_number),
    createdAt: r.created_at,
    name: str("recipient_name") ?? "",
    phone: str("phone") ?? "",
    location: str("country") === "US"
      ? {
          // US: street lines as details; "City, ST 12345" from place/city and region.
          place: str("city") ?? "", city: str("city") ?? "", region: [str("region"), str("postal_code")].filter(Boolean).join(" "),
          details: [str("address_line"), str("address_line2")].filter(Boolean).join(", "),
        }
      : {
          place: str("place") ?? "", city: str("city") ?? "", region: str("region") ?? "",
          details: str("address_line"), digitalAddress: str("digital_address"), lat: num("lat"), lon: num("lon"),
        },
    lines: r.order_items.map((i) => ({
      variantId: i.variant_id, productSlug: i.product_variants?.products?.slug ?? "", productName: i.product_name,
      variantName: i.variant_name, pricePesewas: String(i.unit_price_pesewas), quantity: i.quantity,
    })),
    subtotalPesewas: String(r.subtotal_pesewas),
    deliveryPesewas: String(r.delivery_fee_pesewas),
    ...(r.tax_pesewas ? { taxPesewas: String(r.tax_pesewas) } : {}),
    ...(r.recycling_fee_pesewas ? { recyclingFeePesewas: String(r.recycling_fee_pesewas) } : {}),
    totalPesewas: String(r.total_pesewas ?? r.subtotal_pesewas + r.delivery_fee_pesewas + (r.tax_pesewas ?? 0) + (r.recycling_fee_pesewas ?? 0)),
    tvInches: Math.max(0, ...r.order_items.map((i) => tvInches(i.product_variants?.products?.categories?.slug, i.product_variants?.attributes, i.variant_name))),
    payment: { method: (pay?.payment_method ?? "cod") as PaymentMethod, reference: pay?.provider_reference ?? "" },
    ...(cancelled ? { cancelledAt: cancelled.created_at } : {}),
    db: {
      status: asOrderStatus(r.status),
      ...(r.tracking_number ? { trackingNumber: r.tracking_number } : {}),
      ...(r.carrier ? { carrier: r.carrier } : {}),
      events: [...r.order_events].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((e) => ({ status: e.status, description: e.description ?? "", at: e.created_at })),
      provider: pay?.provider ?? "",
      paymentStatus: pay?.status ?? "",
      refunded: r.payment_transactions.some((p) => p.transaction_type === "refund" && p.status === "succeeded"),
    },
  };
}

