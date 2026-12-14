"use client";
import { useCallback, useEffect, useState } from "react";
import type { LocalOrder } from "./local-orders";
import { cancelDbOrder, fetchDbOrders, ordersClient } from "./db-orders";
import { useLocalOrders } from "./use-local-orders";
import { useLiveTables, type LiveTable } from "@/lib/supabase/realtime";

const LIVE_TABLES = ["orders", "order_events", "payment_transactions"] as const satisfies readonly LiveTable[];

export type OrdersState = {
  /** "online": stored in the database; "device": kept in this browser (site not connected). */
  mode: "online" | "device";
  orders: LocalOrder[];
  ready: boolean;
  failed: boolean;
  cancel: (o: LocalOrder) => Promise<void>;
  reload: () => Promise<void>;
};

/**
 * The shopper's orders from the database when connected, otherwise from this device. With `live`
 * (order pages), status, payment and timeline changes arrive through Realtime as they happen, with
 * no reload and no timed polling (Instant Updates doctrine). Checkout reads them once.
 */
export function useOrders({ live = true }: { live?: boolean } = {}): OrdersState {
  const local = useLocalOrders();
  const sb = ordersClient();
  const [db, setDb] = useState<{ orders: LocalOrder[]; ready: boolean; failed: boolean }>({ orders: [], ready: false, failed: false });

  const reload = useCallback(async () => {
    if (!sb) return;
    try {
      const orders = await fetchDbOrders(sb);
      setDb({ orders, ready: true, failed: false });
    } catch {
      setDb((s) => ({ ...s, ready: true, failed: true }));
    }
  }, [sb]);

  useEffect(() => {
    if (!sb) return;
    const first = setTimeout(() => void reload(), 0);
    return () => clearTimeout(first);
  }, [sb, reload]);
  useLiveTables(LIVE_TABLES, () => void reload(), { enabled: !!sb && live });

  const { cancel: cancelLocal } = local;
  const cancel = useCallback(async (o: LocalOrder) => {
    if (sb && o.id) {
      await cancelDbOrder(sb, o);
      await reload();
    } else cancelLocal(o.number);
  }, [sb, reload, cancelLocal]);

  if (!sb) return { mode: "device", orders: local.orders, ready: true, failed: false, cancel, reload };
  return { mode: "online", ...db, cancel, reload };
}
