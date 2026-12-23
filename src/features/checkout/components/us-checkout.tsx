"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { IconCart, IconExpand, IconLoading, IconLock, IconNext, IconPayment, IconSelected, IconShipping, IconSuccess } from "@/components/ui/icons";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { CHECKOUT_STEPS, StepNav, StepProgress } from "@/components/shared/steps";
import { cn } from "@/lib/cn";
import { formatMoney, lineTotal } from "@/lib/money/format";
import { ChargedInNote } from "@/components/shared/local-price";
import { formatPhone, normalisePhone, usPhoneError } from "@/lib/phone";
import { LOCALE, TIME_ZONE } from "@/config/locale";
import { useCartCheck } from "@/features/cart/use-cart-check";
import { CartUpdates } from "@/features/cart/components/cart-updates";
import type { ReconciledLine } from "@/features/cart/cart-model";
import { formatUsAddress, normaliseZip, validateUsAddress, type UsAddress, type UsAddressErrors } from "@/features/delivery/us-address";
import { isUsStateCode } from "@/config/us-states";
import { US_RETURNS, US_SHIPMENT_LABEL, US_SHIPPING, usDeliveryDays, usDeliveryWindow, usShipmentKind } from "@/config/us-policies";
import { createOrder } from "@/features/orders/local-orders";
import { useLocalOrders } from "@/features/orders/use-local-orders";
import { useOrders } from "@/features/orders/use-orders";
import { ensureSession, ordersClient, placeDbOrder, quoteUsOrder, type UsQuote } from "@/features/orders/db-orders";
import { markReceiptWanted } from "@/features/orders/receipt-delivery";
import { trackAd } from "@/features/marketing/ads";
import { saveEmailOptIn } from "@/features/marketing/email-optin";
import { CardPayment } from "./card-payment";
import { DemoCardFields } from "./demo-card-fields";
import { UsAddressFields } from "./us-address-fields";
import { UsPhoneField } from "./us-phone-field";
import { refusalFix } from "../refusal";
import { usePlaceCheck } from "../use-place-check";
import { CHECKOUT_KEY_STORAGE, CHECKOUT_SAVED_STORAGE, clearCheckoutStorage } from "../checkout-storage";
import { DEMO_CARD, defaultExpiry, testCard, validateDemoCard, type DemoCard, type DemoCardErrors } from "../demo-card";

/**
 * Guided US checkout (HUG_CHOICE_DESIGN_CONSTITUTION.md section 14): Contact → Delivery → Payment →
 * Review, one purpose per screen, Back and Next with chevrons, validation before moving on, details
 * kept in this tab (never card details), and one order summary: beside the step on desktop, folded
 * above it on phones and tablets.
 */
type StepId = "contact" | "delivery" | "payment" | "review";
const STEP_IDS: StepId[] = ["contact", "delivery", "payment", "review"];
const STEP_TITLE: Record<StepId, string> = { contact: "Contact information", delivery: "Delivery address", payment: "Payment", review: "Review and place order" };
const stepNumber = (s: StepId) => STEP_IDS.indexOf(s) + 1;

const EMPTY_ADDRESS: UsAddress = { line1: "", line2: "", city: "", state: "", zip: "" };
type Saved = { name: string; email: string; phone: string; address: UsAddress; emailReceipt: boolean };

type Errors = Partial<Record<"name" | "email" | "phone", string>> & UsAddressErrors & DemoCardErrors;
type CardSession = { orderId: string; orderNumber: string; clientSecret: string; amount: number; testMode: boolean };
type QuoteState = { status: "idle" | "loading" | "error"; message?: string } | { status: "ok"; quote: UsQuote };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A plausible email address (the database checks the same shape). */
const isEmail = (v: string) => v.trim().length <= 254 && /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v.trim());

function readSaved(): Saved | null {
  try {
    const o = JSON.parse(sessionStorage.getItem(CHECKOUT_SAVED_STORAGE) ?? "null") as Partial<Saved> | null;
    if (!o || typeof o !== "object") return null;
    const a = (o.address ?? {}) as Partial<UsAddress>;
    const s = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
    const state = s(a.state, 2);
    return {
      name: s(o.name, 80), email: s(o.email, 254), phone: s(o.phone, 16), emailReceipt: o.emailReceipt !== false,
      address: { line1: s(a.line1, 120), line2: s(a.line2, 60), city: s(a.city, 60), state: isUsStateCode(state) ? state : "", zip: s(a.zip, 10) },
    };
  } catch {
    return null;
  }
}

/** The checkout key for these order details, kept for this tab so a reload or a retry never makes a second order. */
function readKey(): { sig: string; key: string } | null {
  try {
    const o = JSON.parse(sessionStorage.getItem(CHECKOUT_KEY_STORAGE) ?? "null") as { sig?: unknown; key?: unknown } | null;
    return o && typeof o.sig === "string" && typeof o.key === "string" && /^[A-Za-z0-9_-]{8,100}$/.test(o.key) ? { sig: o.sig, key: o.key } : null;
  } catch {
    return null;
  }
}

function stepFromUrl(): StepId {
  const s = new URLSearchParams(window.location.search).get("step");
  return STEP_IDS.includes(s as StepId) ? (s as StepId) : "contact";
}

/**
 * Shipping for previews without the database (ESPR_PREVIEW_FIXTURES): the small-item rule from
 * us-policies.ts. The live store always prices orders in the database (public.quote_order).
 */
function estimateQuote(lines: Pick<ReconciledLine, "pricePesewas" | "quantity">[]): UsQuote {
  const subtotal = lines.reduce((s, l) => s + lineTotal(l.pricePesewas, l.quantity), 0n);
  const shipping = subtotal >= BigInt(US_SHIPPING.freeOverCents) ? 0n : BigInt(US_SHIPPING.flatRateCents);
  return { subtotal, shipping, tax: 0n, recyclingFee: 0n, total: subtotal + shipping, tvInches: 0 };
}

const shortDay = (d: Date) => d.toLocaleDateString(LOCALE, { weekday: "short", month: "short", day: "numeric", timeZone: TIME_ZONE });

export function UsCheckout({ stripeKey, emailReceipts = false }: { stripeKey?: string; emailReceipts?: boolean }) {
  /** Card payments through Stripe once the keys are set up; otherwise the built-in card form. */
  const CARD = !!stripeKey;
  const router = useRouter();
  const [placing, setPlacing] = useState<"idle" | "paying" | "starting" | "card">("idle");
  // Live cart checks pause while an order is being placed, so the cart is not changed under it.
  const { hydrated, check, payable, lines, savings, clear, updates, dismissUpdates, refresh } = useCartCheck({ live: placing === "idle" });
  const { add } = useLocalOrders();
  const { orders, ready: ordersReady } = useOrders({ live: false });
  const last = orders[0];

  const [step, setStep] = useState<StepId>("contact");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [emailReceipt, setEmailReceipt] = useState(true);
  /** Optional, unticked by default: offers by email and one reminder if the order is not finished. */
  const [emailOffers, setEmailOffers] = useState(false);
  const offersSaved = useRef<string | null>(null);
  const [address, setAddress] = useState<UsAddress>(EMPTY_ADDRESS);
  const [demoCard, setDemoCard] = useState<DemoCard>(() => ({ number: DEMO_CARD.number, expiry: defaultExpiry(), cvc: DEMO_CARD.cvc }));
  const [errors, setErrors] = useState<Errors>({});
  const [payStep, setPayStep] = useState(0);
  const [card, setCard] = useState<CardSession | null>(null);
  const [submitError, setSubmitError] = useState<{ message: string; fix: "payment" | "cart" | "delivery" | null } | null>(null);
  const [quoteResult, setQuoteResult] = useState<{ key: string; quote?: UsQuote; error?: string } | null>(null);
  const restored = useRef(false);
  const busy = useRef(false);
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
  const zipCheck = usePlaceCheck(address);

  const contactErrors = useCallback((): Errors => {
    const e: Errors = {};
    if (name.trim().length < 2) e.name = "Enter the name of the person receiving the order";
    if (!isEmail(email)) e.email = "Enter your email address, e.g. name@example.com";
    const p = usPhoneError(phone);
    if (p) e.phone = p;
    return e;
  }, [name, email, phone]);
  const deliveryErrors = useCallback((): Errors => {
    const e: Errors = { ...validateUsAddress(address) };
    if (!e.zip && zipCheck?.status === "mismatch") e.zip = `This ZIP code is in ${zipCheck.city}, ${zipCheck.state}. Check the city, state and ZIP code`;
    return e;
  }, [address, zipCheck]);
  const paymentErrors = useCallback((): Errors => (CARD ? {} : validateDemoCard(demoCard)), [CARD, demoCard]);

  // Restore this tab's details (or the last order's name and phone), then the step from the address bar.
  useEffect(() => {
    if (!hydrated || !ordersReady || restored.current) return;
    restored.current = true;
    const saved = readSaved();
    /* eslint-disable react-hooks/set-state-in-effect -- one-time restore from browser storage */
    if (saved) { setName(saved.name); setEmail(saved.email); setPhone(saved.phone); setAddress(saved.address); setEmailReceipt(saved.emailReceipt); }
    else if (last) { setName(last.name); if (normalisePhone(last.phone)) setPhone(formatPhone(last.phone)); }
    // Signed-in customers: the account email is already known, so it is filled in.
    if (!saved?.email) void ordersClient()?.auth.getSession().then(({ data }) => { const u = data.session?.user; if (u?.email && !u.is_anonymous) setEmail((cur) => cur || u.email!); });
    /* eslint-enable react-hooks/set-state-in-effect */
    const wanted = stepFromUrl();
    if (wanted !== "contact") {
      // Only resume a later step when the earlier ones are complete.
      const contactOk = saved && saved.name.trim().length >= 2 && isEmail(saved.email) && normalisePhone(saved.phone);
      const deliveryOk = contactOk && Object.keys(validateUsAddress(saved.address)).length === 0;
      // Card details are never kept, so a reload on Review goes back to Payment to confirm them.
      const resume: StepId = !contactOk ? "contact" : wanted === "delivery" || !deliveryOk ? "delivery" : wanted === "review" && !CARD ? "payment" : wanted;
      if (resume !== "contact") setStep(resume);
      if (resume !== wanted) window.history.replaceState(null, "", resume === "contact" ? "/checkout" : `/checkout?step=${resume}`);
    }
  }, [hydrated, ordersReady, last, CARD]);

  // Keep details for this tab as they are typed.
  useEffect(() => {
    if (!restored.current) return;
    try { sessionStorage.setItem(CHECKOUT_SAVED_STORAGE, JSON.stringify({ name, email, phone, address, emailReceipt } satisfies Saved)); } catch { /* storage full or blocked: optional */ }
  }, [name, email, phone, address, emailReceipt]);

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

  // Shipping, sales tax and the California e-waste fee from the database (public.quote_order) once
  // the address is known; the street line lets it refuse TVs to a PO box before payment.
  const quoteZip = normaliseZip(address.zip);
  const quoteState = isUsStateCode(address.state) ? address.state : null;
  const quoteItems = payable.map((l) => `${l.variantId}:${l.quantity}`).join(",");
  const quoteKey = check === "ok" && quoteItems && quoteZip && quoteState ? JSON.stringify([quoteState, quoteZip, address.line1.trim(), quoteItems]) : null;
  const sb = ordersClient();
  useEffect(() => {
    if (!quoteKey || !sb) return;
    const [state, zip, line1, list] = JSON.parse(quoteKey) as [string, string, string, string];
    const items = list.split(",").map((x) => { const [variantId, q] = x.split(":"); return { variantId: variantId!, quantity: Number(q) }; });
    let live = true;
    const timer = setTimeout(() => {
      quoteUsOrder(sb, items, { state, zip, line1 })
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
  /** A refusal the address can fix (a TV to a PO box or outside the 48 states). */
  const addressRefusal = quote.status === "error" && quote.message && refusalFix(quote.message) === "delivery" ? quote.message : null;

  if (!hydrated || (check === "loading" && payable.length === 0 && lines.length > 0)) {
    return <div aria-busy className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]"><Skeleton className="h-80 w-full" /><Skeleton className="hidden h-64 w-full lg:block" /></div>;
  }
  if (placing === "idle" && !payable.length) {
    return (
      <div className="space-y-4">
        <CartUpdates updates={updates} onDismiss={dismissUpdates} />
        <EmptyState icon={IconCart} title={lines.length ? "Nothing in your cart can be ordered" : "Your cart is empty"} action={<Button asChild><Link href={lines.length ? "/cart" : "/products"}>{lines.length ? "Review cart" : "Start shopping"}</Link></Button>}>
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
    window.history.pushState(null, "", next === "contact" ? "/checkout" : `/checkout?step=${next}`);
  }

  function failValidation(e: Errors) {
    setErrors(e);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-checkout-step] [aria-invalid=true]")?.focus());
  }

  function next() {
    if (step === "contact") {
      const e = contactErrors();
      if (Object.keys(e).length) return failValidation(e);
      if (phoneE164) setPhone(formatPhone(phoneE164));
      // Saved in the background; checkout never waits for or fails on it.
      const offerKey = emailOffers ? emailClean : null;
      if (offerKey !== offersSaved.current && (emailOffers || offersSaved.current)) {
        const target = emailOffers ? emailClean : offersSaved.current!;
        offersSaved.current = offerKey;
        void saveEmailOptIn({ email: target, name, source: "checkout", subscribe: emailOffers, cart: payable.map((l) => ({ name: l.productName, quantity: l.quantity })) }).catch(() => { offersSaved.current = null; });
      }
      go("delivery");
    } else if (step === "delivery") {
      const e = deliveryErrors();
      if (addressRefusal) e.line1 = addressRefusal;
      if (Object.keys(e).length) return failValidation(e);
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
  /** Same order details → same checkout key (kept for this tab), so a retry, a reload or a double tap never makes a second order. */
  function keyFor(sig: string): string {
    const saved = readKey();
    if (saved?.sig === sig) return saved.key;
    const key = crypto.randomUUID();
    try { sessionStorage.setItem(CHECKOUT_KEY_STORAGE, JSON.stringify({ sig, key })); } catch { /* optional */ }
    return key;
  }

  async function placeOrder() {
    if (busy.current || check !== "ok" || !payable.length) return;
    // Recheck every step: details can change in another tab or after going back.
    const c = contactErrors();
    if (Object.keys(c).length) { setErrors(c); go("contact"); return; }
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
    markReceiptWanted(emailReceipts && emailReceipt);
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
        setSubmitError({ message, fix: refusalFix(message) });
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
    add({ ...order, subtotalPesewas: String(q.subtotal), deliveryPesewas: String(q.shipping), totalPesewas: String(q.total), tvInches: q.tvInches });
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
      setSubmitError({ message, fix: refusalFix(message) });
      refresh();
    }
  }

  async function finishCard(orderId: string) {
    trackAd({ name: "purchase", orderId, valuePesewas: String(quote.status === "ok" ? quote.quote.total : 0n), items: adItems });
    await fetch("/api/checkout/stripe/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }) }).catch(() => null);
    await finish(`/track?order=${orderId}&new=1`);
  }

  /** The order page also clears these when it opens after a payment redirect (3-D Secure, wallets). */
  async function finish(url: string) {
    clearCheckoutStorage();
    clear();
    await sleep(400);
    router.replace(url);
  }

  const invalid = (k: keyof Errors) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `err-${k}` } : {});
  /** Editing a field clears its error from the last Next (it is checked again on the next one). */
  const clearErrors = (...keys: (keyof Errors)[]) => setErrors((e) => (keys.some((k) => e[k]) ? Object.fromEntries(Object.entries(e).filter(([k]) => !keys.includes(k as keyof Errors))) : e));
  const changeAddress = (a: UsAddress) => {
    // City, state and ZIP are checked together, so changing one clears all three.
    const place = a.city !== address.city || a.state !== address.state || a.zip !== address.zip;
    clearErrors(...(a.line1 !== address.line1 ? (["line1"] as const) : []), ...(place ? (["city", "state", "zip"] as const) : []));
    setAddress(a);
  };
  const money = (v: bigint | undefined, pending: string) => (v === undefined ? <span className="text-muted">{pending}</span> : v === 0n ? "Free" : formatMoney(v));
  const pendingLabel = quote.status === "loading" ? "Calculating…" : quote.status === "error" ? "—" : "After address";
  const q = quote.status === "ok" ? quote.quote : undefined;
  const subtotal = payable.reduce((s, l) => s + lineTotal(l.pricePesewas, l.quantity), 0n);
  const total = q ? q.total : subtotal;
  const itemCount = payable.reduce((n, l) => n + l.quantity, 0);
  const [street, cityLine] = formatUsAddress(address);
  const kind = usShipmentKind(q?.tvInches ?? 0);
  const [d0, d1] = usDeliveryDays(q?.tvInches ?? 0);
  const shippingDays = `${d0}–${d1} business days`;
  const [eta0, eta1] = usDeliveryWindow(new Date(), q?.tvInches ?? 0);
  const n = stepNumber(step);

  const totals = (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between"><dt className="text-muted">Subtotal ({itemCount} item{itemCount === 1 ? "" : "s"})</dt><dd>{formatMoney(subtotal)}</dd></div>
      {savings > 0n ? <div className="flex justify-between font-semibold text-danger"><dt>You save</dt><dd>{formatMoney(savings)}</dd></div> : null}
      <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>{money(q?.shipping, pendingLabel)}</dd></div>
      <div className="flex justify-between"><dt className="text-muted">Sales tax</dt><dd>{q ? formatMoney(q.tax) : <span className="text-muted">{pendingLabel}</span>}</dd></div>
      {q && q.recyclingFee > 0n ? <div className="flex justify-between"><dt className="text-muted">California e-waste fee</dt><dd data-testid="recycling-fee">{formatMoney(q.recyclingFee)}</dd></div> : null}
      <div className="flex items-baseline justify-between border-t border-line pt-2"><dt className="font-bold">{q ? "Total" : "Estimated total"}</dt><dd className="text-lg font-bold text-accent-700" data-testid="checkout-total">{formatMoney(total)}</dd></div>
      {total > 0n ? <div><ChargedInNote minor={total} /></div> : null}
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

  const shippingMethod = (
    <div className={cn("flex items-center gap-3 rounded-lg border p-3 text-sm", addressRefusal ? "border-danger bg-danger-50" : "border-navy bg-navy-50")} data-testid="shipping-method">
      <IconShipping aria-hidden className="size-5 shrink-0 text-navy" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-navy">{US_SHIPMENT_LABEL[kind]}</span>
        <span className="block text-xs text-muted">{addressRefusal ?? (q ? `${shippingDays} · arrives ${shortDay(eta0)} – ${shortDay(eta1)}` : `${shippingDays} after your address`)}</span>
      </span>
      <span className="shrink-0 font-semibold">{money(q?.shipping, quote.status === "loading" ? "Calculating…" : "")}</span>
    </div>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
      <div ref={top} className="min-w-0 space-y-4 scroll-mt-24">
        <StepProgress steps={CHECKOUT_STEPS} current={n} className="rounded-xl border border-line bg-surface px-2 py-3 shadow-card md:px-4" />

        {/* Phones and tablets: the one order summary folds above the step (Review lists the items itself). */}
        {step !== "review" ? (
          <details className="group rounded-xl border border-line bg-surface shadow-card lg:hidden" data-testid="summary-compact">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 text-sm [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2 font-semibold text-navy"><IconCart aria-hidden className="size-4" /> Order summary <IconExpand aria-hidden className="size-4 transition-transform group-open:rotate-180" /></span>
              <span className="font-bold text-accent-700">{formatMoney(total)}</span>
            </summary>
            <div className="border-t border-line px-4 pb-4">
              {summaryItems}
              <div className="mt-2 border-t border-line pt-2">{totals}</div>
              <Link href="/cart" className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-navy underline">Edit cart</Link>
            </div>
          </details>
        ) : null}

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

          {step === "contact" ? (
            <form noValidate onSubmit={(e) => { e.preventDefault(); next(); }} className="space-y-4">
              <div>
                <Label htmlFor="name">Full name</Label>
                <Input id="name" value={name} onChange={(e) => { setName(e.target.value); clearErrors("name"); }} autoComplete="name" maxLength={80} {...invalid("name")} />
                {errors.name ? <FieldError id="err-name">{errors.name}</FieldError> : null}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" inputMode="email" value={email} onChange={(e) => { setEmail(e.target.value); clearErrors("email"); }} onBlur={() => setEmail((v) => v.trim())} autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} {...invalid("email")} />
                  {errors.email ? <FieldError id="err-email">{errors.email}</FieldError> : <FieldHint>Used only for this order.</FieldHint>}
                </div>
                <UsPhoneField value={phone} onChange={(v) => { setPhone(v); clearErrors("phone"); }} error={errors.phone} />
              </div>
              {emailReceipts ? (
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line p-3 text-sm">
                  <input type="checkbox" checked={emailReceipt} onChange={(e) => setEmailReceipt(e.target.checked)} className="size-5 accent-navy" />
                  <span><span className="block font-medium text-ink">Email me my receipt</span><span className="block text-xs text-muted">Sent to the address above when your order is placed.</span></span>
                </label>
              ) : null}
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line p-3 text-sm">
                <input type="checkbox" checked={emailOffers} onChange={(e) => setEmailOffers(e.target.checked)} className="size-5 accent-navy" data-testid="email-offers" />
                <span><span className="block font-medium text-ink">Email me offers</span><span className="block text-xs text-muted">Plus one reminder if you don&apos;t finish this order. Unsubscribe any time.</span></span>
              </label>
              <StepNav backHref="/cart" backLabel="Cart" nextType="submit" nextLabel="Continue to delivery" nextTestId="step-next" />
            </form>
          ) : step === "delivery" ? (
            <form noValidate onSubmit={(e) => { e.preventDefault(); next(); }} className="space-y-4">
              <UsAddressFields value={address} onChange={changeAddress} errors={errors} zipCheck={zipCheck} />
              {shippingMethod}
              <StepNav onBack={() => go("contact")} nextType="submit" nextLabel="Continue to payment" nextTestId="step-next" />
            </form>
          ) : step === "payment" ? (
            <form noValidate onSubmit={(e) => { e.preventDefault(); next(); }} className="space-y-4">
              <div className="flex items-center gap-3 rounded-lg border border-navy bg-navy-50 p-3">
                <IconPayment aria-hidden className="size-6 shrink-0 text-navy" strokeWidth={1.6} />
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-navy">Credit or debit card</span><span className="block text-xs text-muted">Visa, Mastercard, American Express or Discover</span></span>
                <IconSelected aria-hidden className="size-4 shrink-0 text-accent-600" />
              </div>
              {CARD ? (
                <p className="rounded-lg bg-canvas p-3 text-sm">You&apos;ll enter your card, Apple Pay or Google Pay after reviewing your order. Payments are processed securely by Stripe; we never see your card number.</p>
              ) : (
                <DemoCardFields value={demoCard} onChange={setDemoCard} errors={errors} />
              )}
              <p className="flex items-center gap-1.5 text-xs text-muted"><IconLock aria-hidden className="size-3.5" /> Secure, encrypted payment. You won&apos;t be charged until you place your order.</p>
              <StepNav onBack={() => go("delivery")} nextType="submit" nextLabel="Review order" nextTestId="step-next" />
            </form>
          ) : (
            <div className="space-y-4">
              <ul className="divide-y divide-line rounded-lg border border-line" aria-label="Your details">
                <ReviewRow title="Contact" onEdit={() => go("contact")} disabled={placing !== "idle"}>
                  <span className="block truncate font-medium text-ink">{name.trim()}</span>
                  <span className="block truncate text-muted">{emailClean} · {phoneE164 ? formatPhone(phoneE164) : ""}</span>
                </ReviewRow>
                <ReviewRow title="Delivery" onEdit={() => go("delivery")} disabled={placing !== "idle"}>
                  <span className="block truncate">{street}</span>
                  <span className="block truncate text-muted">{cityLine}</span>
                </ReviewRow>
                <ReviewRow title="Shipping" onEdit={() => go("delivery")} disabled={placing !== "idle"}>
                  <span className="block truncate">{US_SHIPMENT_LABEL[kind]} · {money(q?.shipping, pendingLabel)}</span>
                  <span className="block truncate text-muted">{shippingDays}{q ? ` · arrives ${shortDay(eta0)} – ${shortDay(eta1)}` : ""}</span>
                </ReviewRow>
                <ReviewRow title="Payment" onEdit={() => go("payment")} disabled={placing !== "idle"}>
                  {CARD ? <span className="block truncate">Card, Apple Pay or Google Pay</span> : <span className="block" data-testid="review-card">{brand} ending {last4}</span>}
                </ReviewRow>
              </ul>
              <details className="group rounded-lg border border-line lg:hidden" data-testid="review-items">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 text-sm [&::-webkit-details-marker]:hidden">
                  <span className="font-semibold text-navy">Items ({itemCount})</span>
                  <IconExpand aria-hidden className="size-4 text-muted transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t border-line px-3">{summaryItems}<Link href="/cart" className="inline-flex min-h-11 items-center text-sm font-semibold text-navy underline">Edit cart</Link></div>
              </details>
              <div className="rounded-lg bg-canvas p-3 lg:hidden">{totals}</div>
              {placing === "card" && card ? (
                <div className="rounded-lg border border-line p-3 md:p-4">
                  <CardPayment publishableKey={stripeKey!} clientSecret={card.clientSecret} orderId={card.orderId} orderNumber={card.orderNumber} amountLabel={formatMoney(BigInt(card.amount))} testMode={card.testMode} onPaid={() => finishCard(card.orderId)} />
                </div>
              ) : (
                <>
                  <p className="text-xs text-muted">By placing your order you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/returns" className="underline">return policy</Link>.</p>
                  <StepNav onBack={() => go("payment")} onNext={() => void placeOrder()} busy={placing !== "idle"} disabled={check !== "ok" || quote.status === "loading"} nextLabel={placing === "starting" ? "Preparing payment…" : <>Place order<span className="hidden sm:inline"> · {formatMoney(total)}</span></>} nextTestId="place-order" />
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
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><IconLock aria-hidden className="size-3.5 text-success" /> Secure checkout · {US_RETURNS.days}-day returns</p>
      </aside>

      {placing === "paying" ? (
        <div role="dialog" aria-modal="true" aria-labelledby="paying-title" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-surface p-6 text-center shadow-raised">
            {payStep < 2 ? <IconLoading aria-hidden className="mx-auto size-10 animate-spin text-navy" /> : <IconSelected aria-hidden className="mx-auto size-10 rounded-full bg-success p-2 text-white" />}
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

/** A completed step on Review: tick, what was entered, and a chevron to change it (the whole row is the button). */
function ReviewRow({ title, onEdit, disabled, children }: { title: string; onEdit: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <li>
      <button type="button" onClick={onEdit} disabled={disabled} className="flex min-h-14 w-full items-center gap-3 p-3 text-left text-sm hover:bg-canvas disabled:opacity-60">
        <IconSuccess aria-hidden className="size-5 shrink-0 fill-success text-white" />
        <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-navy"><span className="sr-only">Edit </span>{title}</span>{children}</span>
        <IconNext aria-hidden className="size-4 shrink-0 text-muted" />
      </button>
    </li>
  );
}
