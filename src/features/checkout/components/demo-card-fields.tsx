"use client";
import { CreditCard } from "lucide-react";
import { FieldError, Input, Label } from "@/components/ui/input";
import { formatCardNumber, formatExpiry, testCard, type DemoCard, type DemoCardErrors } from "../demo-card";

/**
 * Card details for the test-mode demo, filled with Stripe's public test card (editable). Only test
 * cards are accepted; the number stays in this page and is never stored or sent.
 */
export function DemoCardFields({ value, onChange, errors }: { value: DemoCard; onChange: (next: DemoCard) => void; errors: DemoCardErrors }) {
  const invalid = (k: keyof DemoCardErrors) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `err-${k}` } : {});
  const brand = testCard(value.number)?.brand;
  return (
    <div className="mt-4 space-y-3 rounded-lg border border-line p-3 md:p-4" data-testid="demo-card">
      <p className="text-sm"><strong className="text-navy">Demo payment (test mode):</strong> the test card is filled in for you. No real money moves. You can edit it, or try <span className="font-mono">4000 0000 0000 0002</span> to see a declined card.</p>
      <div className="grid gap-3 sm:grid-cols-6">
        <div className="sm:col-span-6">
          <Label htmlFor="card-number">Card number</Label>
          <div className="relative">
            <Input id="card-number" value={value.number} onChange={(e) => onChange({ ...value, number: formatCardNumber(e.target.value) })} inputMode="numeric" autoComplete="off" maxLength={23} className="pr-24 font-mono" {...invalid("cardNumber")} />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center gap-1.5 text-xs font-semibold text-muted">
              <CreditCard aria-hidden className="size-4" />{brand ?? ""}
            </span>
          </div>
          {errors.cardNumber ? <FieldError id="err-cardNumber">{errors.cardNumber}</FieldError> : null}
        </div>
        <div className="sm:col-span-3">
          <Label htmlFor="card-expiry">Expiry (MM / YY)</Label>
          <Input id="card-expiry" value={value.expiry} onChange={(e) => onChange({ ...value, expiry: formatExpiry(e.target.value) })} inputMode="numeric" autoComplete="off" maxLength={7} className="font-mono" {...invalid("cardExpiry")} />
          {errors.cardExpiry ? <FieldError id="err-cardExpiry">{errors.cardExpiry}</FieldError> : null}
        </div>
        <div className="sm:col-span-3">
          <Label htmlFor="card-cvc">Security code (CVC)</Label>
          <Input id="card-cvc" value={value.cvc} onChange={(e) => onChange({ ...value, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })} inputMode="numeric" autoComplete="off" maxLength={4} className="font-mono" {...invalid("cardCvc")} />
          {errors.cardCvc ? <FieldError id="err-cardCvc">{errors.cardCvc}</FieldError> : null}
        </div>
      </div>
    </div>
  );
}
