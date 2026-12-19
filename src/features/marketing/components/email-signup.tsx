"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { IconLoading, IconMail, IconSelected } from "@/components/ui/icons";
import { MARKET } from "@/config/market";
import { looksLikeEmail, saveEmailOptIn } from "../email-optin";

/** "Get deals by email": optional sign-up above the footer where WhatsApp sign-up is off. Hidden during checkout. */
export function EmailSignup() {
  const path = usePathname();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "done">("idle");
  const [error, setError] = useState("");
  if (path?.startsWith("/checkout") || !MARKET.databaseReady || MARKET.whatsAppSignUp) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!looksLikeEmail(email)) { setError("Enter an email address, e.g. name@example.com"); return; }
    setError("");
    setState("saving");
    try {
      await saveEmailOptIn({ email, source: "newsletter", subscribe: true });
      setState("done");
    } catch (err) {
      setState("idle");
      const code = err instanceof Error ? err.message : "";
      setError(code === "limit" ? "You've already signed up a few addresses from this device." : code === "email" ? "Check the email address." : "Sorry, we couldn't sign you up. Please try again.");
    }
  }

  return (
    <section aria-labelledby="email-signup" className="border-t border-line bg-navy-50">
      <div className="container-page flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-navy text-white"><IconMail aria-hidden className="size-5" /></span>
          <div>
            <h2 id="email-signup" className="text-lg font-bold">Get deals by email</h2>
            <p className="text-sm text-muted">New arrivals and offers, now and then. Unsubscribe any time.</p>
          </div>
        </div>
        {state === "done" ? (
          <p role="status" className="flex items-center gap-2 text-sm font-semibold text-success"><IconSelected aria-hidden className="size-5" />You&apos;re signed up. Thanks!</p>
        ) : (
          <form onSubmit={submit} noValidate className="w-full md:max-w-md">
            <Label htmlFor="deals-email" className="sr-only">Your email address</Label>
            <div className="flex gap-2">
              <Input id="deals-email" type="email" inputMode="email" autoComplete="email" placeholder="name@example.com" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)}
                className="flex-1" aria-invalid={error ? true : undefined} aria-describedby={error ? "deals-email-error" : undefined} />
              <Button type="submit" disabled={state === "saving"} className="shrink-0">
                {state === "saving" ? <IconLoading aria-hidden className="animate-spin" /> : null}Sign up
              </Button>
            </div>
            {error ? <FieldError id="deals-email-error">{error}</FieldError> : null}
          </form>
        )}
      </div>
    </section>
  );
}
