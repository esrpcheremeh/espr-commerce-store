import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { Button } from "@/components/ui/button";
import { SITE } from "@/config/site";
import { dbProgress } from "@/features/orders/local-orders";
import { OrderReceipt } from "@/features/orders/components/order-receipt";
import { OrderTracking } from "@/features/orders/components/order-tracking";
import { ReceiptActions } from "@/features/orders/components/receipt-tools";
import { nameSlug, receiptPath } from "@/features/orders/receipt-link";
import { orderFromLink } from "@/features/orders/server/order-link";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ number: string; name: string }>; searchParams: Promise<{ k?: string | string[] }> };

const load = cache(async (number: string, key: string | undefined) => orderFromLink(number, key));

async function read({ params, searchParams }: Props) {
  const [{ number, name }, { k }] = await Promise.all([params, searchParams]);
  const key = typeof k === "string" ? k : undefined;
  const no = decodeURIComponent(number);
  return { no, name, key, order: await load(no, key) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { no, order } = await read(props);
  const base = { robots: { index: false, follow: false }, referrer: "no-referrer" as const };
  if (!order) return { ...base, title: "Receipt not found" };
  const title = `Receipt ${no} for ${order.name}`;
  const description = `Your ${SITE.legalName} receipt and delivery status for order ${no}.`;
  return { ...base, title, description, openGraph: { title: `${title} | ${SITE.shortName}`, description, siteName: SITE.name, type: "website" } };
}

/**
 * Receipt magic link (constitution section 14): `/receipt/<order number>/<customer-name>?k=<key>`.
 * One order's receipt and status, read only, without the street address or phone number. A wrong
 * or edited key shows "not found"; a different name in the path goes to the order's own name.
 */
export default async function ReceiptLinkPage(props: Props) {
  const { no, name, key, order } = await read(props);
  if (!order?.db || !key) notFound();
  if (name !== nameSlug(order.name)) redirect(`${receiptPath(order.number, order.name)}?k=${encodeURIComponent(key)}`);
  const p = dbProgress({ ...order, db: order.db });
  return (
    <div className="container-page py-5 md:py-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-4 print:hidden">
          <h1 className="text-2xl font-bold text-navy md:text-3xl">Receipt for {order.name}</h1>
          <p className="mt-1 text-sm text-muted">Order {no} · {SITE.legalName}</p>
        </header>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
          <OrderReceipt order={order} paymentState={p.payment} address="city" actions={<ReceiptActions />} className="lg:order-2" />
          <OrderTracking order={order} progress={p} />
        </div>
        <div className="mt-4 print:hidden"><Button asChild variant="outline"><Link href="/products">Continue shopping</Link></Button></div>
      </div>
    </div>
  );
}
