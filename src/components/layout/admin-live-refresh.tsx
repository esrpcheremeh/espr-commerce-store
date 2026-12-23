"use client";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useLiveTables } from "@/lib/supabase/realtime";

const TABLES = ["orders", "order_events", "payment_transactions", "product_variants", "products", "product_reviews", "marketing_contacts"] as const;

/**
 * Keeps every admin page current (Instant Updates doctrine): when an order, its timeline, a payment
 * stock, a product, a review or a marketing contact changes, the server data of the open page is refreshed in place. router.refresh() keeps
 * scroll position, open menus and anything typed; nothing reloads. Renders nothing.
 */
export function AdminLiveRefresh() {
  const router = useRouter();
  const refresh = useCallback(() => router.refresh(), [router]);
  useLiveTables(TABLES, refresh);
  return null;
}
