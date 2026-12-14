import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { ReceiptView } from "@/features/orders/components/receipt-view";

export const metadata: Metadata = { title: "Receipt", robots: { index: false } };
export const dynamic = "force-static";

/** Printable, downloadable receipt for an order (HUG_CHOICE_DESIGN_CONSTITUTION.md section 14). */
export default function ReceiptPage() {
  return (
    <div className="container-page py-5 md:py-8">
      <Suspense fallback={<Skeleton className="mx-auto h-96 w-full max-w-xl" />}><ReceiptView /></Suspense>
    </div>
  );
}
