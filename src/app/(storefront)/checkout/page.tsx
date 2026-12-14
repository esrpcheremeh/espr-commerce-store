import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { CheckoutForm } from "@/features/checkout/components/checkout-form";
import { stripeStatus } from "@/server/config/stripe";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-static";

export default function CheckoutPage() {
  return (
    <div className="container-page py-5 md:py-8">
      <h1 className="mb-4 flex items-center gap-2 text-2xl font-bold md:mb-6 md:text-3xl">
        Checkout <Lock aria-label="Secure checkout" className="size-5 text-success" />
      </h1>
      {/* Card payments switch on when Stripe and the server key are fully set up (DEPLOYMENT.md). */}
      <CheckoutForm stripeKey={stripeReady() ? process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY : undefined} />
    </div>
  );
}

function stripeReady(): boolean {
  return stripeStatus().ready && !!process.env.SUPABASE_SECRET_KEY?.startsWith("sb_secret_") && !!process.env.NEXT_PUBLIC_SUPABASE_URL;
}
