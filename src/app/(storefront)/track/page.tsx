import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { OrdersHub } from "@/features/orders/components/orders-hub";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };
export const dynamic = "force-static";

/** One place for orders: confirmation after checkout, live progress, receipt and order history. */
export default function TrackPage() {
  return (
    <div className="container-page py-5 md:py-8">
      <div className="mx-auto max-w-6xl">
        <PageHeader title="My orders" />
        <Suspense fallback={<Skeleton className="mx-auto h-40 w-full max-w-3xl" />}><OrdersHub /></Suspense>
      </div>
    </div>
  );
}
