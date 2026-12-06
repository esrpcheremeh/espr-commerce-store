import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { OrdersHub } from "@/features/orders/components/orders-hub";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };
export const dynamic = "force-static";

/** One place for orders: confirmation after checkout, live progress, receipt and order history. */
export default function TrackPage() {
  return (
    <div className="container-page py-6 md:py-10">
      <h1 className="mb-5 text-2xl font-bold md:text-3xl">My orders</h1>
      <Suspense fallback={<Skeleton className="h-40 w-full" />}><OrdersHub /></Suspense>
    </div>
  );
}
