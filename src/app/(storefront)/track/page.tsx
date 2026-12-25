import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { OrdersHub } from "@/features/orders/components/orders-hub";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };
export const dynamic = "force-static";

/** One place for orders: confirmation after checkout, live progress, receipt and order history. */
export default function TrackPage() {
  return (
    <div className="container-page py-3 md:py-6">
      <div className="mx-auto max-w-6xl">
        <Suspense fallback={<Skeleton className="mx-auto h-40 w-full max-w-3xl" />}><OrdersHub /></Suspense>
      </div>
    </div>
  );
}
