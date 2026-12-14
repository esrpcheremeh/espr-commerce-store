"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { IconBack, IconOrders } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { useHydrated } from "@/features/cart/use-cart";
import { orderKey } from "../local-orders";
import { useNow } from "../use-local-orders";
import { useOrders } from "../use-orders";
import { useOrderReceipt } from "../receipt-delivery";
import { OrderReceipt } from "./order-receipt";
import { OrderQr, ReceiptActions } from "./receipt-tools";
import { progressOf } from "./orders-hub";

/** The receipt page (/track/receipt?order=…): the one receipt, its private QR link, print and PDF. */
export function ReceiptView() {
  const hydrated = useHydrated();
  const key = useSearchParams().get("order") ?? "";
  const { orders, ready } = useOrders();
  const now = useNow(15000);
  const order = orders.find((o) => orderKey(o) === key || o.number === key);
  const { url } = useOrderReceipt(order, false);
  if (!hydrated || !ready || !now) return <Skeleton className="mx-auto h-96 w-full max-w-xl" />;
  if (!order) {
    return (
      <EmptyState icon={IconOrders} title="We can't find this receipt" action={<Button asChild variant="outline"><Link href="/track">All orders</Link></Button>}>
        Receipts open on the phone or computer the order was placed on, or in your account when you&apos;re signed in.
      </EmptyState>
    );
  }
  const p = progressOf(order, now);
  return (
    <div className="mx-auto max-w-xl space-y-3">
      <Link href={`/track?order=${orderKey(order)}`} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-navy hover:underline print:hidden"><IconBack aria-hidden className="size-4" /> Order {order.number}</Link>
      <OrderReceipt order={order} paymentState={p.payment} qr={url ? <OrderQr url={url} /> : undefined} actions={<ReceiptActions />} />
    </div>
  );
}
