import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Lock } from "lucide-react";
import { CheckoutForm } from "@/features/checkout/components/checkout-form";
import { UsCheckout } from "@/features/checkout/components/us-checkout";
import { stripeStatus } from "@/server/config/stripe";
import { receiptEmailCredentials } from "@/server/config/email";
import { MARKET } from "@/config/market";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-static";

export default function CheckoutPage() {
  // Card payments switch on when Stripe and the server key are fully set up (DEPLOYMENT.md).
  const stripeKey = stripeReady() ? process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY : undefined;
  if (MARKET.address === "us-postal") {
    return (
      <div className="container-page py-4 md:py-6">
        <nav aria-label="Breadcrumb" className="mb-2 text-xs text-muted md:text-sm">
          <ol className="flex items-center gap-1">
            <li><Link href="/" className="hover:underline">Home</Link></li>
            <li aria-hidden><ChevronRight className="size-3.5" /></li>
            <li><Link href="/cart" className="hover:underline">Cart</Link></li>
            <li aria-hidden><ChevronRight className="size-3.5" /></li>
            <li aria-current="page" className="font-semibold text-ink">Checkout</li>
          </ol>
        </nav>
        <div className="mb-4 border-l-4 border-accent pl-3 md:mb-5">
          <h1 className="flex items-center gap-2 text-2xl font-bold md:text-3xl">
            Checkout <Lock aria-label="Secure checkout" className="size-5 text-success" />
          </h1>
          <p className="text-sm text-muted">Contact, delivery, payment, then review: one short step at a time.</p>
        </div>
        <UsCheckout stripeKey={stripeKey} emailReceipts={!!receiptEmailCredentials() && !!process.env.NEXT_PUBLIC_SUPABASE_URL} />
      </div>
    );
  }
  return (
    <div className="container-page py-5 md:py-8">
      <h1 className="mb-4 flex items-center gap-2 text-2xl font-bold md:mb-6 md:text-3xl">
        Checkout <Lock aria-label="Secure checkout" className="size-5 text-success" />
      </h1>
      <CheckoutForm stripeKey={stripeKey} />
    </div>
  );
}

function stripeReady(): boolean {
  return stripeStatus().ready && !!process.env.SUPABASE_SECRET_KEY?.startsWith("sb_secret_") && !!process.env.NEXT_PUBLIC_SUPABASE_URL;
}
