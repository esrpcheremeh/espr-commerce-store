import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { formatMoney } from "@/lib/money/format";
import { formatAccraDate } from "@/lib/time/format";
import { OrderStatusBadge } from "@/features/orders/components/order-status-badge";
import { OrderList } from "@/features/orders/components/orders-hub";
import { listMyOrders } from "@/features/orders/server/customer-orders";
import { requireViewer } from "@/server/auth/viewer";

export const metadata: Metadata = { title: "My orders" };

export default async function MyOrdersPage() {
  const { supabase } = await requireViewer("/account/orders");
  const orders = await listMyOrders(supabase);
  if (!orders.length) {
    // Orders placed on this device (checkout before payments are switched on).
    return (
      <OrderList
        empty={
          <EmptyState icon={Package} title="No orders yet" action={<Button asChild><Link href="/products">Start shopping</Link></Button>}>
            When you place an order, you can follow its status and delivery here.
          </EmptyState>
        }
      />
    );
  }
  return (
    <ul className="divide-y divide-line rounded-lg border border-line">
      {orders.map((o) => (
        <li key={o.order_id}>
          <Link href={`/account/orders/${o.order_id}`} className="flex items-center gap-3 p-4 hover:bg-canvas">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-navy">Order #{o.order_number}</p>
              <p className="text-sm text-muted">{o.created_at ? formatAccraDate(o.created_at) : ""}</p>
            </div>
            <div className="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
              <OrderStatusBadge status={o.status} />
              <span className="font-bold">{formatMoney(o.total_pesewas ?? 0)}</span>
            </div>
            <ChevronRight aria-hidden className="size-4 text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
