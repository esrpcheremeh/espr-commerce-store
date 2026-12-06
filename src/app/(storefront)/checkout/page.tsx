import type { Metadata } from "next";
import { Lock } from "lucide-react";
import { CheckoutForm } from "@/features/checkout/components/checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export const dynamic = "force-static";

export default function CheckoutPage() {
  return (
    <div className="container-page py-5 md:py-8">
      <h1 className="mb-4 flex items-center gap-2 text-2xl font-bold md:mb-6 md:text-3xl">
        Checkout <Lock aria-label="Secure checkout" className="size-5 text-success" />
      </h1>
      <CheckoutForm />
    </div>
  );
}
