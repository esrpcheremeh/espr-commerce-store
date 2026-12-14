import { Lock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { CHECKOUT_STEPS, StepProgress } from "@/components/shared/steps";
import { MARKET } from "@/config/market";

/**
 * Shown the instant "Continue to checkout" is tapped (prefetched with the cart page): the checkout
 * title, the step bar on Contact and the form outline, replaced by the checkout as soon as it is ready.
 */
export default function CheckoutLoading() {
  const us = MARKET.address === "us-postal";
  return (
    <div className="container-page py-4 md:py-6" aria-busy="true">
      <span className="sr-only" role="status">Opening checkout…</span>
      {us ? <Skeleton className="mb-2 h-4 w-40" /> : null}
      <div className={us ? "mb-4 border-l-4 border-accent pl-3 md:mb-5" : "mb-4 md:mb-6"}>
        <h1 className="flex items-center gap-2 text-2xl font-bold md:text-3xl">Checkout <Lock aria-label="Secure checkout" className="size-5 text-success" /></h1>
        {us ? <p className="text-sm text-muted">Contact, delivery, payment, then review: one short step at a time.</p> : null}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          {us ? <StepProgress steps={CHECKOUT_STEPS} current={0} className="rounded-xl border border-line bg-surface px-2 py-3 shadow-card md:px-4" /> : null}
          <div className="space-y-4 rounded-xl border border-line bg-surface p-4 shadow-card md:p-6">
            <Skeleton className="h-6 w-48" />
            {Array.from({ length: 3 }, (_, i) => <div key={i} className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-11 w-full" /></div>)}
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
        <Skeleton className="hidden h-64 w-full lg:block" />
      </div>
    </div>
  );
}
