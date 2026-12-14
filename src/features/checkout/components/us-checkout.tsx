"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, CreditCard, LoaderCircle, Lock, Pencil, ShoppingBag, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { CHECKOUT_STEPS, StepNav, StepProgress } from "@/components/shared/steps";
import { cn } from "@/lib/cn";
import { formatMoney, lineTotal } from "@/lib/money/format";
import { formatPhone, normalisePhone } from "@/lib/phone";
import { useCartCheck } from "@/features/cart/use-cart-check";
import { CartUpdates } from "@/features/cart/components/cart-updates";
import type { ReconciledLine } from "@/features/cart/cart-model";
import { formatUsAddress, normaliseZip, validateUsAddress, type UsAddress, type UsAddressErrors } from "@/features/delivery/us-address";
import { isUsStateCode } from "@/config/us-states";
import { US_RETURNS, US_SHIPPING } from "@/config/us-policies";
import { createOrder } from "@/features/orders/local-orders";
import { useLocalOrders } from "@/features/orders/use-local-orders";
import { useOrders } from "@/features/orders/use-orders";
import { ensureSession, ordersClient, placeDbOrder, quoteUsOrder, type UsQuote } from "@/features/orders/db-orders";
import { trackAd } from "@/features/marketing/ads";
import { MARKET } from "@/config/market";
import { CardPayment } from "./card-payment";
import { DemoCardFields } from "./demo-card-fields";
import { UsAddressFields } from "./us-address-fields";
import { DEMO_CARD, defaultExpiry, testCard, validateDemoCard, type DemoCard, type DemoCardErrors } from "../demo-card";

/**
 * Guided US checkout (DESIGN_SYSTEM.md, "Guided checkout"): Cart (the cart page) → Delivery →
 * Payment → Review and place order. One short step at a time, a progress bar, Back and Next,
 * validation before moving on, details kept in this tab (never card details), and the order
 * summary beside the form on desktop or folded above it on smaller screens.
 */
type StepId = "delivery" | "payment" | "review";
const STEP_IDS: StepId[] = ["delivery", "payment", "review"];
const STEP_TITLE: Record<StepId, string> = { delivery: "Delivery information", payment: "Payment", review: "Review and place order" };
/** Position in CHECKOUT_STEPS (Cart is 1). */
const stepNumber = (s: StepId) => STEP_IDS.indexOf(s) + 2;

const EMPTY_ADDRESS: UsAddress = { line1: "", line2: "", city: "", state: "", zip: "" };
/** Delivery and contact details kept for this tab only, so Back, a reload or a trip to the cart never loses them. */
const SAVED_KEY = "espr.checkout.v1";
type Saved = { name: string; email: string; phone: string; address: UsAddress };

type Errors = Partial<Record<"name" | "email" | "phone", string>> & UsAddressErrors & DemoCardErrors;
type CardSession = { orderId: string; orderNumber: string; clientSecret: string; amount: number; testMode: boolean };
type QuoteState = { status: "idle" | "loading" | "error"; message?: string } | { status: "ok"; quote: UsQuote };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A plausible email address (the database checks the same shape). */
const isEmail = (v: string) => v.trim().length <= 254 && /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v.trim());

function readSaved(): Saved | null {
  try {
    const o = JSON.parse(sessionStorage.getItem(SAVED_KEY) ?? "null") as Partial<Saved> | null;
    if (!o || typeof o !== "object") return null;
    const a = (o.address ?? {}) as Partial<UsAddress>;
    const s = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
    const state = s(a.state, 2);
    return { name: s(o.name, 80), email: s(o.email, 254), phone: s(o.phone, 16), address: { line1: s(a.line1, 120), line2: s(a.line2, 60), city: s(a.city, 60), state: isUsStateCode(state) ? state : "", zip: s(a.zip, 10) } };
  } catch {
    return null;
  }
}

function stepFromUrl(): StepId {
  const s = new URLSearchParams(window.location.search).get("step");
  return STEP_IDS.includes(s as StepId) ? (s as StepId) : "delivery";
}

/**
 * Shipping for previews without the database (ESPR_PREVIEW_FIXTURES): the small-item rule from
 * us-policies.ts. The live store always prices orders in the database (public.quote_order).
 */
function estimateQuote(lines: Pick<ReconciledLine, "pricePesewas" | "quantity">[]): UsQuote {
  const subtotal = lines.reduce((s, l) => s + lineTotal(l.pricePesewas, l.quantity), 0n);
  const shipping = subtotal >= BigInt(US_SHIPPING.freeOverCents) ? 0n : BigInt(US_SHIPPING.flatRateCents);
  return { subtotal, shipping, tax: 0n, total: subtotal + shipping };
}

export function UsCheckout({ stripeKey }: { stripeKey?: string }) {
  /** Card payments through Stripe once the keys are set up; otherwise the built-in card form. */
  const CARD = !!stripeKey;
  const router = useRouter();
  const [placing, setPlacing] = useState<"idle" | "paying" | "starting" | "card">("idle");
  // Live cart checks pause while an order is being placed, so the cart is not changed under it.
  const { hydrated, check, payable, lines, savings, clear, updates, dismissUpdates, refresh } = useCartCheck({ live: placing === "idle" });
  const { add } = useLocalOrders();
  const { orders, ready: ordersReady } = useOrders({ live: false });
  const last = orders[0];

  const [step, setStep] = useState<StepId>("delivery");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState<UsAddress>(EMPTY_ADDRESS);
  const [demoCard, setDemoCard] = useState<DemoCard>(() => ({ number: DEMO_CARD.number, expiry: defaultExpiry(), cvc: DEMO_CARD.cvc }));
  const [errors, setErrors] = useState<Errors>({});
  const [payStep, setPayStep] = useState(0);
  const [card, setCard] = useState<CardSession | null>(null);
  const [submitError, setSubmitError] = useState<{ message: string; fix: "payment" | "cart" | "delivery" | null } | null>(null);
  const [quoteResult, setQuoteResult] = useState<{ key: string; quote?: UsQuote; error?: string } | null>(null);
  const restored = useRef(false);
  const busy = useRef(false);
  const checkoutKey = useRef<{ sig: string; key: string } | null>(null);
  const tracked = useRef(false);
  const top = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const phoneE164 = normalisePhone(phone);
  const emailClean = email.trim().toLowerCase();
  const brand = testCard(demoCard.number)?.brand ?? "Card";
  const last4 = demoCard.number.replace(/\D/g, "").slice(-4);
  const dropped = lines.filter((l) => l.status === "out-of-stock" || l.status === "unavailable");
  const adItems = payable.map((l) => ({ id: l.productSlug, name: l.productName, pricePesewas: l.pricePesewas, quantity: l.quantity }));

  const deliveryErrors = useCallback((): Errors => {
    const e: Errors = { ...validateUsAddress(address) };
    if (name.trim().length < 2) e.name = "Enter the name of the person receiving the order";
    if (!isEmail(email)) e.email = "Enter your email address, e.g. name@example.com";
    if (!normalisePhone(phone)) e.phone = `Enter a US phone number, e.g. ${MARKET.phone.example}`;
    return e;
  }, [address, name, email, phone]);
  const paymentErrors = useCallback((): Errors => (CARD ? {} : validateDemoCard(demoCard)), [CARD, demoCard]);

  // Restore this tab's details (or the last order's name and phone), then the step from the address bar.
  useEffect(() => {
    if (!hydrated || !ordersReady || restored.current) return;
    restored.current = true;
    const saved = readSaved();
    /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from browser storage */
    if (saved) { setName(saved.name); setEmail(saved.email); setPhone(saved.phone); setAddress(saved.address); }
    else if (last) { setName(last.name); if (normalisePhone(last.phone)) setPhone(formatPhone(last.phone)); }
    // Signed-in customers: the account email is already known, so it is filled in.
    if (!saved?.email) void ordersClient()?.auth.getSession().then(({ data }) => { const u = data.session?.user; if (u?.email && !u.is_anonymous) setEmail((cur) => cur || u.email!); });
    /* eslint-enable react-hooks/set-state-in-effect */
    const wanted = stepFromUrl();
    if (wanted !== "delivery") {
      // Only resume a later step when the earlier ones are complete.
      const ok = saved && Object.keys(validateUsAddress(saved.address)).length === 0 && saved.name.trim().length >= 2 && isEmail(saved.email) && normalisePhone(saved.phone);
      // Card details are never kept, so a reload on Review goes back to Payment to confirm them.
      const resume: StepId = !ok ? "delivery" : wanted === "review" && !CARD ? "payment" : wanted;
      if (resume !== "delivery") setStep(resume);
      if (resume !== wanted) window.history.replaceState(null, "", resume === "delivery" ? "/checkout" : `/checkout?step=${resume}`);
    }
  }, [hydrated, ordersReady, last, CARD]);

  // Keep details for this tab as they are typed.
  useEffect(() => {
    if (!restored.current) return;
    try { sessionStorage.setItem(SAVED_KEY, JSON.stringify({ name, email, phone, address } satisfies Saved)); } catch { /* storage full or blocked: optional */ }
  }, [name, email, phone, address]);

  // Browser Back and Forward move between steps.
  useEffect(() => {
    const onPop = () => { setStep(stepFromUrl()); setSubmitError(null); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Each step starts at its top, with focus on its heading (screen readers announce it).
  useEffect(() => {
    if (!moved.current) return;
    const el = top.current;
    if (el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 88), behavior: "smooth" });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    if (tracked.current || check !== "ok" || !payable.length) return;
    tracked.current = true;
    trackAd({ name: "begin_checkout", valuePesewas: String(payable.reduce((s, l) => s + lineTotal(l.pricePesewas, l.quantity), 0n)), items: adItems });
  }, [check, payable, adItems]);

  // Shipping and sales tax from the database (public.quote_order) once state and ZIP are known.
  const quoteZip = normaliseZip(address.zip);
  const quoteState = isUsStateCode(address.state) ? address.state : null;
  const quoteItems = payable.map((l) => `${l.variantId}:${l.quantity}`).join(",");
  const quoteKey = check === "ok" && quoteItems && quoteZip && quoteState ? `${quoteState}|${quoteZip}|${quoteItems}` : null;
  const sb = ordersClient();
  useEffect(() => {
    if (!quoteKey || !sb) return;
    const [state, zip, list] = quoteKey.split("|") as [string, string, string];
    const items = list.split(",").map((x) => { const [variantId, q] = x.split(":"); return { variantId: variantId!, quantity: Number(q) }; });
    let live = true;
    const timer = setTimeout(() => {
      quoteUsOrder(sb, items, { state, zip })
        .then((quote) => { if (live) setQuoteResult({ key: quoteKey, quote }); })
        .catch((err: unknown) => { if (live) setQuoteResult({ key: quoteKey, error: err instanceof Error ? err.message : undefined }); });
    }, 350);
    return () => { live = false; clearTimeout(timer); };
  }, [quoteKey, sb]);
  const quote: QuoteState = !quoteKey ? { status: "idle" }
    : !sb ? { status: "ok", quote: estimateQuote(payable) }
    : quoteResult?.key !== quoteKey ? { status: "loading" }
    : quoteResult.quote ? { status: "ok", quote: quoteResult.quote }
    : { status: "error", message: quoteResult.error };

  if (!hydrated || (check === "loading" && payable.length === 0 && lines.length > 0)) {
    return <div aria-busy className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]"><Skeleton className="h-80 w-full" /><Skeleton className="hidden h-64 w-full lg:block" /></div>;
  }
  if (placing === "idle" && !payable.length) {
    return (
      <div className="space-y-4">
      <CartUpdates updates={updates} onDismiss={dismissUpdates} />
      <EmptyState icon={ShoppingBag} title={lines.length ? "Nothing in your cart can be ordered" : "Your cart is empty"} action={<Button asChild><Link href={lines.length ? "/cart" : "/products"}>{lines.length ? "Review cart" : "Start shopping"}</Link></Button>}>
        {lines.length ? "The items in your cart are out of stock or no longer available." : "Add products to your cart to check out."}
      </EmptyState>
      </div>
    );
  }

  function go(next: StepId) {
    moved.current = true;
    setErrors({});
    setSubmitError(null);
    setStep(next);
    const url = next === "delivery" ? "/checkout" : `/checkout?step=${next}`;
    window.history.pushState(null, "", url);
  }

  function failValidation(e: Errors) {
    setErrors(e);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-checkout-step] [aria-invalid=true]")?.focus());
  }

  function next() {
    if (step === "delivery") {
      const e = deliveryErrors();
      if (Object.keys(e).length) return failValidation(e);
      if (phoneE164) setPhone(formatPhone(phoneE164));
      go("payment");
    } else if (step === "payment") {
      const e = paymentErrors();
      if (Object.keys(e).length) return failValidation(e);
      go("review");
    }
  }

  const addressPayload = () => ({
    line1: address.line1.trim(), line2: address.line2?.trim() || undefined, city: address.city.trim(), state: address.state, zip: normaliseZip(address.zip) ?? address.zip.trim(),
  });
  /** Same order details → same checkout key, so a retry or a double tap never makes a second order. */
  function keyFor(sig: string): string {
    if (checkoutKey.current?.sig !== sig) checkoutKey.current = { sig, key: crypto.randomUUID() };
    return checkoutKey.current.key;
  }

  async function placeOrder() {
    if (busy.current || check !== "ok" || !payable.length) return;
    // Recheck every step: details can change in another tab or after going back.
    const d = deliveryErrors();
    if (Object.keys(d).length) { setErrors(d); go("delivery"); return; }
    const p = paymentErrors();
    if (Object.keys(p).length) { setErrors(p); go("payment"); return; }
    if (quote.status !== "ok") { setSubmitError({ message: quote.status === "error" ? quote.message ?? "We couldn't calculate shipping. Check the address." : "Shipping is still being calculated. Try again in a moment.", fix: quote.status === "error" ? "delivery" : null }); return; }
    if (!CARD && testCard(demoCard.number)?.outcome === "declined") {
      setSubmitError({ message: `Your ${brand} ending ${last4} was declined. Use another card.`, fix: "payment" });
      return;
    }
    busy.current = true;
    setSubmitError(null);
    try {
      if (CARD && sb) await startCard(sb);
      else await placeSimulated();
    } finally {
      busy.current = false;
    }
  }

  async function placeSimulated() {
    setPlacing("paying");
    setPayStep(0);
    const items = payable.map((l) => ({ variantId: l.variantId, quantity: l.quantity }));
    if (sb) {
      // The database prices the order, takes the stock (never below zero) and records the payment.
      const key = keyFor(JSON.stringify({ name: name.trim(), email: emailClean, phoneE164, a: addressPayload(), items }));
      try {
        const [id] = await Promise.all([
          placeDbOrder(sb, { checkoutKey: key, name, email: emailClean, phone: phoneE164!, location: { place: address.city, city: address.city, region: address.state }, usAddress: address, lines: payable, method: "card" }),
          sleep(1200).then(() => setPayStep(1)).then(() => sleep(1400)),
        ]);
        setPayStep(2);
        trackAd({ name: "purchase", orderId: id, valuePesewas: String(quote.status === "ok" ? quote.quote.total : 0n), items: adItems });
        await finish(`/track?order=${id}&new=1`);
      } catch (err) {
        setPlacing("idle");
        const message = err instanceof Error ? err.message : "We couldn't place your order. Try again.";
        setSubmitError({ message, fix: /sold out|no longer available/.test(message) ? "cart" : /address/.test(message) ? "delivery" : null });
        refresh();
      }
      return;
    }
    // Preview without the database: the order is kept on this device.
    await sleep(1200);
    setPayStep(1);
    await sleep(1400);
    setPayStep(2);
    const q = estimateQuote(payable);
    const [street] = formatUsAddress(address);
    const order = createOrder({
      name, phone: phoneE164!,
      location: { place: address.city.trim(), city: address.city.trim(), region: `${address.state} ${normaliseZip(address.zip) ?? address.zip}`, details: street },
      lines: payable.map(({ variantId, productSlug, productName, variantName, pricePesewas, quantity }) => ({ variantId, productSlug, productName, variantName, pricePesewas, quantity })),
      payment: { method: "card", account: `${brand} •••• ${last4}` },
    });
    add({ ...order, subtotalPesewas: String(q.subtotal), deliveryPesewas: String(q.shipping), totalPesewas: String(q.total) });
    trackAd({ name: "purchase", orderId: order.number, valuePesewas: String(q.total), items: adItems });
    await finish(`/track?order=${order.number}&new=1`);
  }

  /** Stripe: the server creates the order (pending, stock held) and a PaymentIntent for the database total. */
  async function startCard(client: NonNullable<typeof sb>) {
    setPlacing("starting");
    try {
      await ensureSession(client);
      const payload = { name: name.trim(), email: emailClean, phone: phoneE164!, address: addressPayload(), items: payable.map((l) => ({ variantId: l.variantId, quantity: l.quantity })) };
      const res = await fetch("/api/checkout/stripe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, checkoutKey: keyFor(JSON.stringify(payload)) }) });
      const body = (await res.json().catch(() => ({}))) as Partial<CardSession> & { status?: string; error?: string };
      if (!res.ok || !body.orderId) throw new Error(body.error ?? "We couldn't start your payment. Try again.");
      if (body.status === "paid") { await finishCard(body.orderId); return; }
      setCard(body as CardSession);
      setPlacing("card");
    } catch (err) {
      setPlacing("idle");
      const message = err instanceof Error ? err.message : "We couldn't start your payment. Try again.";
      setSubmitError({ message, fix: /sold out|no longer available/.test(message) ? "cart" : null });
      refresh();
    }
  }

  async function finishCard(orderId: string) {
    trackAd({ name: "purchase", orderId, valuePesewas: String(quote.status === "ok" ? quote.quote.total : 0n), items: adItems });
    await fetch("/api/checkout/stripe/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }) }).catch(() => null);
    await finish(`/track?order=${orderId}&new=1`);
  }

  async function finish(url: string) {
    try { sessionStorage.removeItem(SAVED_KEY); } catch { /* optional */ }
    clear();
    await sleep(400);
    router.replace(url);
  }

  const invalid = (k: keyof Errors) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `err-${k}` } : {});
  const money = (v: bigint | undefined, pending: string) => (v === undefined ? <span className="text-muted">{pending}</span> : v === 0n ? "Free" : formatMoney(v));
  const pendingLabel = quote.status === "loading" ? "Calculating…" : quote.status === "error" ? "—" : "After address";
  const q = quote.status === "ok" ? quote.quote : undefined;
  const subtotal = payable.reduce((s, l) => s + lineTotal(l.pricePesewas, l.quantity), 0n);
  const total = q ? q.total : subtotal;
  const itemCount = payable.reduce((n, l) => n + l.quantity, 0);
  const [street, cityLine] = formatUsAddress(address);
  const shippingDays = `${US_SHIPPING.smallItemDays[0]}–${US_SHIPPING.smallItemDays[1]} business days`;

  const totals = (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between"><dt className="text-muted">Subtotal ({itemCount} item{itemCount === 1 ? "" : "s"})</dt><dd>{formatMoney(subtotal)}</dd></div>
      {savings > 0n ? <div className="flex justify-between font-semibold text-danger"><dt>You save</dt><dd>{formatMoney(savings)}</dd></div> : null}
      <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{money(q?.shipping, pendingLabel)}</dd></div>
      <div className="flex justify-between"><dt className="text-muted">Sales tax</dt><dd>{q ? formatMoney(q.tax) : <span className="text-muted">{pendingLabel}</span>}</dd></div>
      <div className="flex items-baseline justify-between border-t border-line pt-2"><dt className="font-bold">{q ? "Total" : "Estimated total"}</dt><dd className="text-lg font-bold text-accent-700" data-testid="checkout-total">{formatMoney(total)}</dd></div>
    </dl>
  );

  const summaryItems = (
    <ul className="divide-y divide-line text-sm">
      {payable.map((l) => (
        <li key={l.variantId} className="flex justify-between gap-3 py-2">
          <span className="min-w-0"><span className="block truncate font-medium text-ink">{l.productName}</span><span className="text-xs text-muted">{l.variantName} · Qty {l.quantity}</span></span>
          <span className="shrink-0 font-semibold">{formatMoney(lineTotal(l.pricePesewas, l.quantity))}</span>
        </li>
      ))}
    </ul>
  );

  const n = stepNumber(step);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
      <div ref={top} className="min-w-0 space-y-4 scroll-mt-24">
        <StepProgress steps={CHECKOUT_STEPS} current={n} className="rounded-xl border border-line bg-surface px-2 py-3 shadow-card md:px-4" />

        {/* Phones and tablets: the summary folds above the step. */}
        <details className="group rounded-xl border border-line bg-surface shadow-card lg:hidden" data-testid="summary-compact">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 text-sm [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2 font-semibold text-navy"><ShoppingBag aria-hidden className="size-4" /> Order summary <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" /></span>
            <span className="font-bold text-accent-700">{formatMoney(total)}</span>
          </summary>
          <div className="border-t border-line px-4 pb-4">
            {summaryItems}
            <div className="mt-2 border-t border-line pt-2">{totals}</div>
            <Link href="/cart" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-navy underline">Edit cart</Link>
          </div>
        </details>

        <CartUpdates updates={updates} onDismiss={dismissUpdates} />
        {dropped.length && placing !== "idle" ? <Notice tone="warning" role="status" title="Some items can't be ordered">{dropped.map((l) => l.productName).join(", ")} {dropped.length === 1 ? "isn't" : "aren't"} available and won&apos;t be included.</Notice> : null}
        {check === "error" ? <Notice tone="warning" role="alert" title="We couldn't check current prices">Check your connection, then try again.</Notice> : null}

        <section data-checkout-step={step} aria-labelledby="step-title" className="rounded-xl border border-line bg-surface p-4 shadow-card md:p-6">
          <div className="mb-4 flex items-start justify-between gap-3 border-b border-line pb-3">
            <h2 id="step-title" ref={heading} tabIndex={-1} className="text-lg font-bold outline-none md:text-xl">{STEP_TITLE[step]}</h2>
            <span className="shrink-0 pt-1 text-xs font-semibold text-muted">Step {n} of {CHECKOUT_STEPS.length}</span>
          </div>

          {submitError ? (
            <Notice tone="warning" role="alert" title={"Your order wasn't placed"} className="mb-4">
              {submitError.message} You haven&apos;t been charged.{" "}
              {submitError.fix === "payment" ? <button type="button" onClick={() => go("payment")} className="font-semibold underline">Change payment</button>
                : submitError.fix === "cart" ? <span>We&apos;ve updated your cart: check the order summary, then place your order again.</span>
                : submitError.fix === "delivery" ? <button type="button" onClick={() => go("delivery")} className="font-semibold underline">Edit address</button> : null}
            </Notice>
          ) : null}

          {step === "delivery" ? (
            <form noValidate onSubmit={(e) => { e.preventDefault(); next(); }} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="name">Full name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} {...invalid("name")} />
                  {errors.name ? <FieldError id="err-name">{errors.name}</FieldError> : null}
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setEmail((v) => v.trim())} autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} {...invalid("email")} />
                  {errors.email ? <FieldError id="err-email">{errors.email}</FieldError> : <FieldHint>Used only for this order.</FieldHint>}
                </div>
                <div>
                  <Label htmlFor="phone">Phone number</Label>
                  <div className="relative">
                    <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted">{MARKET.phone.prefix}</span>
                    <Input id="phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} onBlur={() => { if (phoneE164) setPhone(formatPhone(phoneE164)); }} autoComplete="tel-national" placeholder={MARKET.phone.placeholder} className="pl-9" maxLength={16} {...invalid("phone")} />
                  </div>
                  {errors.phone ? <FieldError id="err-phone">{errors.phone}</FieldError> : <FieldHint>For delivery updates.</FieldHint>}
                </div>
              </div>
              <UsAddressFields value={address} onChange={setAddress} errors={errors} />
              <div className="flex items-center gap-3 rounded-lg border border-navy bg-navy-50 p-3 text-sm" data-testid="shipping-method">
                <Truck aria-hidden className="size-5 shrink-0 text-navy" />
                <span className="min-w-0 flex-1"><span className="block font-semibold text-navy">Standard shipping</span><span className="block text-xs text-muted">{shippingDays}, tracked to your door</span></span>
                <span className="shrink-0 font-semibold">{money(q?.shipping, quote.status === "loading" ? "Calculating…" : "")}</span>
              </div>
              <StepNav backHref="/cart" backLabel="Cart" nextType="submit" nextLabel="Continue to payment" nextTestId="step-next" />
            </form>
          ) : step === "payment" ? (
            <form noValidate onSubmit={(e) => { e.preventDefault(); next(); }} className="space-y-4">
              <div className="flex items-center gap-3 rounded-lg border border-navy bg-navy-50 p-3">
                <CreditCard aria-hidden className="size-6 shrink-0 text-navy" strokeWidth={1.6} />
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-navy">Credit or debit card</span><span className="block text-xs text-muted">Visa, Mastercard, American Express or Discover</span></span>
                <Check aria-hidden className="size-4 shrink-0 text-accent-600" />
              </div>
              {CARD ? (
                <p className="rounded-lg bg-canvas p-3 text-sm">You&apos;ll enter your card, Apple Pay or Google Pay after reviewing your order. Payments are processed securely by Stripe; we never see your card number.</p>
              ) : (
                <DemoCardFields value={demoCard} onChange={setDemoCard} errors={errors} />
              )}
              <p className="flex items-center gap-1.5 text-xs text-muted"><Lock aria-hidden className="size-3.5" /> Secure, encrypted payment. You won&apos;t be charged until you place your order.</p>
              <StepNav onBack={() => go("delivery")} nextType="submit" nextLabel="Review order" nextTestId="step-next" />
            </form>
          ) : (
            <div className="space-y-4">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <ReviewBlock title="Deliver to" onEdit={() => go("delivery")} disabled={placing !== "idle"}>
                  <span className="block font-medium text-ink">{name.trim()}</span>
                  <span className="block">{street}</span>
                  <span className="block">{cityLine}</span>
                  <span className="block text-muted">{phoneE164 ? formatPhone(phoneE164) : ""}</span>
                  <span className="block break-all text-muted">{emailClean}</span>
                </ReviewBlock>
                <ReviewBlock title="Payment" onEdit={() => go("payment")} disabled={placing !== "idle"}>
                  {CARD ? <span className="block">Card, Apple Pay or Google Pay via Stripe</span> : <span className="block" data-testid="review-card">{brand} ending {last4}</span>}
                  <span className="block text-muted">Standard shipping · {shippingDays}</span>
                </ReviewBlock>
              </dl>
              <div className="rounded-lg border border-line px-3 pb-2">
                <div className="flex items-center justify-between pt-2"><h3 className="text-sm font-semibold text-navy">Items</h3><Link href="/cart" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-navy underline"><Pencil aria-hidden className="size-3.5" /> Edit cart</Link></div>
                {summaryItems}
              </div>
              <div className="rounded-lg bg-canvas p-3">{totals}</div>
              {placing === "card" && card ? (
                <div className="rounded-lg border border-line p-3 md:p-4">
                  <CardPayment publishableKey={stripeKey!} clientSecret={card.clientSecret} orderId={card.orderId} orderNumber={card.orderNumber} amountLabel={formatMoney(BigInt(card.amount))} testMode={card.testMode} onPaid={() => finishCard(card.orderId)} />
                </div>
              ) : (
                <>
                  <p className="text-xs text-muted">By placing your order you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/returns" className="underline">return policy</Link>.</p>
                  <StepNav onBack={() => go("payment")} onNext={() => void placeOrder()} busy={placing !== "idle"} disabled={check !== "ok" || quote.status === "loading"} nextLabel={placing === "starting" ? "Preparing payment…" : CARD ? "Place order and pay" : "Place order"} nextTestId="place-order" />
                </>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Desktop: the summary stays beside the step. */}
      <aside aria-labelledby="summary" className="hidden rounded-xl border border-line bg-surface p-5 shadow-card lg:sticky lg:top-24 lg:block">
        <div className="flex items-center justify-between"><h2 id="summary" className="text-lg font-bold">Order summary</h2><Link href="/cart" className="text-sm font-semibold text-navy underline">Edit cart</Link></div>
        <div className="mt-2">{summaryItems}</div>
        <div className="mt-2 border-t border-line pt-3">{totals}</div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><Lock aria-hidden className="size-3.5 text-success" /> Secure checkout · {US_RETURNS.days}-day returns</p>
      </aside>

      {placing === "paying" ? (
        <div role="dialog" aria-modal="true" aria-labelledby="paying-title" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-surface p-6 text-center shadow-raised">
            {payStep < 2 ? <LoaderCircle aria-hidden className="mx-auto size-10 animate-spin text-navy" /> : <Check aria-hidden className="mx-auto size-10 rounded-full bg-success p-2 text-white" />}
            <h2 id="paying-title" className="mt-4 text-lg font-bold" aria-live="polite">
              {payStep === 2 ? "Payment approved" : payStep === 0 ? "Contacting the card network…" : `Authorizing ${brand} ending ${last4}…`}
            </h2>
            <p className="mt-1 text-sm text-muted">{payStep === 2 ? "Opening your order…" : "This takes a few seconds."}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ReviewBlock({ title, onEdit, disabled, children }: { title: string; onEdit: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-line p-3">
      <div className="flex items-center justify-between gap-2">
        <dt className="text-sm font-semibold text-navy">{title}</dt>
        <button type="button" onClick={onEdit} disabled={disabled} className={cn("inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-navy underline disabled:opacity-50")}><Pencil aria-hidden className="size-3.5" /> Edit</button>
      </div>
      <dd className="mt-1 text-sm">{children}</dd>
    </div>
  );
}
