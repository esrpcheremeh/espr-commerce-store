"use client";
import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js/pure";
import type { Stripe as StripeJs } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

const loaders = new Map<string, Promise<StripeJs | null>>();
/** Stripe.js, loaded once per page from js.stripe.com (card details stay inside Stripe's frames). */
function stripeJs(key: string) {
  if (!loaders.has(key)) loaders.set(key, loadStripe(key));
  return loaders.get(key)!;
}

/** Store colours for Stripe's payment form (globals.css tokens: navy, red accent, line). */
const APPEARANCE = {
  theme: "stripe" as const,
  variables: {
    colorPrimary: "#082d55",
    colorText: "#101828",
    colorDanger: "#b42318",
    colorBackground: "#ffffff",
    borderRadius: "8px",
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
    spacingUnit: "4px",
  },
  rules: { ".Input": { borderColor: "#dce3ea", boxShadow: "none" }, ".Input:focus": { borderColor: "#082d55" } },
};

export type CardPaymentProps = {
  publishableKey: string;
  clientSecret: string;
  orderId: string;
  orderNumber: string;
  amountLabel: string;
  testMode: boolean;
  /** Called once Stripe has taken (or is processing) the payment. */
  onPaid: () => void | Promise<void>;
};

/** Stripe Payment Element: card, Apple Pay, Google Pay and Link, embedded in the checkout. */
export function CardPayment(props: CardPaymentProps) {
  return (
    <Elements stripe={stripeJs(props.publishableKey)} options={{ clientSecret: props.clientSecret, appearance: APPEARANCE, loader: "auto" }}>
      <PayForm {...props} />
    </Elements>
  );
}

function PayForm({ orderId, orderNumber, amountLabel, testMode, onPaid }: CardPaymentProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function pay() {
    if (!stripe || !elements || busy) return;
    setBusy(true);
    setError(null);
    const { error: failure, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: { return_url: `${window.location.origin}/track?order=${orderId}&new=1` },
    });
    if (failure) {
      setError(failure.type === "card_error" || failure.type === "validation_error" ? failure.message ?? "Check your card details." : "The payment didn't go through. Try again or use another card.");
      setBusy(false);
      return;
    }
    if (paymentIntent && (paymentIntent.status === "succeeded" || paymentIntent.status === "processing")) {
      await onPaid();
      return;
    }
    setError("The payment wasn't completed. Try again.");
    setBusy(false);
  }

  return (
    <div className="space-y-4" data-testid="card-payment">
      <p className="text-sm text-muted">Order #{orderNumber} is reserved for you. Pay to confirm it.</p>
      {testMode ? (
        <p className="rounded-lg bg-canvas p-3 text-sm">
          <strong className="text-navy">Stripe test mode:</strong> no real money moves. Use card <span className="font-mono">4242 4242 4242 4242</span>, any future date and any 3-digit CVC.{" "}
          {/* Stripe's form cannot be filled in by the site (card fields are Stripe's own), so offer a one-tap copy. */}
          <button type="button" onClick={() => { void navigator.clipboard?.writeText("4242424242424242").then(() => setCopied(true)); }} className="min-h-9 font-semibold text-navy underline">{copied ? "Copied" : "Copy card number"}</button>
        </p>
      ) : null}
      <PaymentElement onReady={() => setReady(true)} options={{ layout: { type: "accordion", defaultCollapsed: false, radios: "if_multiple", spacedAccordionItems: false }, wallets: { applePay: "auto", googlePay: "auto" } }} />
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      <Button type="button" size="lg" className="w-full" disabled={!stripe || !ready || busy} onClick={() => void pay()}>
        {busy ? <Loader2 aria-hidden className="animate-spin" /> : <Lock aria-hidden />} {busy ? "Processing…" : `Pay ${amountLabel}`}
      </Button>
      <p className="text-center text-xs text-muted">Payments are processed securely by Stripe. We never see or store your card number.</p>
    </div>
  );
}
