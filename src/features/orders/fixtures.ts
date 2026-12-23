/**
 * PREVIEW FIXTURES — sample orders for the admin workspace on preview deployments only.
 * Not real customers or transactions; never written to any database; always labelled "Sample data".
 */
import { MARKET } from "@/config/market";
import type { OrderStatus } from "./status";

export type FixtureOrder = {
  id: string; orderNumber: number; customer: string; city: string; region: string; status: OrderStatus;
  totalPesewas: string; createdAt: string; items: { name: string; variant: string; sku: string; qty: number; unitPesewas: string }[];
};

const NAMES = ["Customer A", "Customer B", "Customer C", "Customer D", "Customer E", "Customer F"];
const PLACES: [string, string][] = MARKET.id === "us"
  ? [["New York", "NY"], ["Houston", "TX"], ["Atlanta", "GA"], ["Chicago", "IL"], ["Phoenix", "AZ"], ["Columbus", "OH"]]
  : [["Accra", "Greater Accra"], ["Kumasi", "Ashanti"], ["Tamale", "Northern"], ["Takoradi", "Western"], ["Cape Coast", "Central"], ["Ho", "Volta"]];
const STATUSES: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "delivered", "cancelled", "delivered"];
const ITEMS: [string, string, string, number][] = [
  ["Rice Cooker 1.8 L", "1.8 L", "SAMPLE-006-1", 45000], ["Rechargeable LED Lantern", "Standard", "SAMPLE-001-1", 18500],
  ["Insulated Water Flask 1 L", "Navy", "SAMPLE-007-1", 15500], ["Cotton Polo Shirt", "L", "SAMPLE-009-2", 12000],
  ["USB-C Fast Charger 25W", "With 1m cable", "SAMPLE-002-2", 12000], ["Shea Butter Body Lotion 400 ml", "400 ml", "SAMPLE-012-1", 6500],
];

const BASE = Date.UTC(2026, 11, 6, 10, 0, 0);

export const FIXTURE_ORDERS: FixtureOrder[] = Array.from({ length: 16 }, (_, i) => {
  const [city, region] = PLACES[i % PLACES.length]!;
  const items = [ITEMS[i % ITEMS.length]!, ...(i % 3 === 0 ? [ITEMS[(i + 2) % ITEMS.length]!] : [])].map(([name, variant, sku, unit], j) => ({ name, variant, sku, qty: 1 + ((i + j) % 2), unitPesewas: String(unit) }));
  const total = items.reduce((s, it) => s + Number(it.unitPesewas) * it.qty, 0) + 2500;
  return {
    id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    orderNumber: 1016 - i,
    customer: NAMES[i % NAMES.length]!,
    city, region,
    status: STATUSES[i % STATUSES.length]!,
    totalPesewas: String(total),
    createdAt: new Date(BASE - i * 19 * 3600 * 1000).toISOString(),
    items,
  };
});

export const FIXTURE_DELIVERY_FEE_PESEWAS = "2500";
