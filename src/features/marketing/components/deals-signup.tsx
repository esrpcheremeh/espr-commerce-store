"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Check, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon";
import { normaliseGhanaPhone } from "@/features/orders/local-orders";
import { saveWhatsAppOptIn } from "../whatsapp-optin";
import { MARKET } from "@/config/market";

/** "Get deals on WhatsApp": a short, optional sign-up above the footer. Hidden during checkout. */
export function DealsSignup() {
  const path = usePathname();
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "done">("idle");
  const [error, setError] = useState("");
  // Hidden during checkout, and in a market the database does not accept numbers for yet.
  if (path?.startsWith("/checkout") || !MARKET.databaseReady || !MARKET.whatsAppSignUp) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const e164 = normaliseGhanaPhone(phone);
    if (!e164) { setError("Enter a Ghana mobile number, e.g. 024 123 4567"); return; }
    setError("");
    setState("saving");
    try {
      await saveWhatsAppOptIn({ phone: e164, source: "deals", subscribe: true });
      setState("done");
    } catch (err) {
      setState("idle");
      setError(err instanceof Error && err.message === "limit" ? "You've already signed up a few numbers from this phone." : "Sorry, we couldn't sign you up. Please try again.");
    }
  }

  return (
    <section aria-labelledby="deals-signup" className="border-t border-line bg-success-50">
      <div className="container-page flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-whatsapp-dark text-white"><WhatsAppIcon className="size-6" /></span>
          <div>
            <h2 id="deals-signup" className="text-lg font-bold">Get deals on WhatsApp</h2>
            <p className="text-sm text-muted">New offers and price drops, sent to your WhatsApp. No spam. Reply STOP any time.</p>
          </div>
        </div>
        {state === "done" ? (
          <p role="status" className="flex items-center gap-2 text-sm font-semibold text-success"><Check aria-hidden className="size-5" />You&apos;re in! Look out for our deals on WhatsApp.</p>
        ) : (
          <form onSubmit={submit} noValidate className="w-full md:max-w-md">
            <Label htmlFor="deals-phone" className="sr-only">Your WhatsApp number</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted">+233</span>
                <Input id="deals-phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="024 123 4567" maxLength={16} value={phone} onChange={(e) => setPhone(e.target.value)} className="pl-14" aria-invalid={error ? true : undefined} aria-describedby={error ? "deals-error" : undefined} />
              </div>
              <Button type="submit" disabled={state === "saving"} className="shrink-0">
                {state === "saving" ? <LoaderCircle aria-hidden className="animate-spin" /> : null}Join
              </Button>
            </div>
            {error ? <FieldError id="deals-error">{error}</FieldError> : null}
          </form>
        )}
      </div>
    </section>
  );
}
