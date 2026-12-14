"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, Check, CreditCard, LoaderCircle, Lock, MapPin, Pencil, ShoppingBag, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/cn";
import { formatMoney, lineTotal } from "@/lib/money/format";
import { useCartCheck } from "@/features/cart/use-cart-check";
import { CartUpdates } from "@/features/cart/components/cart-updates";
import { LocationSearch } from "@/features/delivery/components/location-search";
import { deliveryPoint, formatLocation, normaliseDigitalAddress, quoteFor } from "@/features/delivery/location";
import { useDeliveryLocation } from "@/features/delivery/use-delivery-location";
import { createOrder, formatGhanaPhone, momoNetwork, normaliseGhanaPhone, orderTotals, type PaymentMethod } from "@/features/orders/local-orders";
import { formatPhone, normalisePhone } from "@/lib/phone";
import { normaliseZip, validateUsAddress, type UsAddress, type UsAddressErrors } from "@/features/delivery/us-address";
import { isUsStateCode } from "@/config/us-states";
import { UsAddressFields } from "./us-address-fields";
import { useLocalOrders } from "@/features/orders/use-local-orders";
import { ensureSession, ordersClient, placeDbOrder, quoteUsOrder, type UsQuote } from "@/features/orders/db-orders";
import { CardPayment } from "./card-payment";
import { DemoCardFields } from "./demo-card-fields";
import { DEMO_CARD, defaultExpiry, testCard, validateDemoCard, type DemoCard, type DemoCardErrors } from "../demo-card";
import { useOrders } from "@/features/orders/use-orders";
import { trackAd } from "@/features/marketing/ads";
import { saveWhatsAppOptIn } from "@/features/marketing/whatsapp-optin";
import { SITE } from "@/config/site";
import { MARKET } from "@/config/market";

const ALL_METHODS: { id: PaymentMethod; label: string; hint: string; Icon: typeof Smartphone }[] = [
  { id: "momo", label: "Mobile Money", hint: "MTN, Telecel or AirtelTigo", Icon: Smartphone },
  { id: "card", label: "Card", hint: MARKET.id === "us" ? "Visa, Mastercard, American Express or Discover" : "Visa or Mastercard", Icon: CreditCard },
  { id: "cod", label: "Pay on delivery", hint: "Cash or MoMo when it arrives", Icon: Banknote },
];
/** Payment methods this market offers, in its order. */
const METHODS = MARKET.payments.map((id) => ALL_METHODS.find((m) => m.id === id)!);
/** US-style postal address (street, city, state, ZIP) instead of Ghana's place search. */
const US = MARKET.address === "us-postal";
const EMPTY_US_ADDRESS: UsAddress = { line1: "", line2: "", city: "", state: "", zip: "" };

type Errors = Partial<Record<"place" | "name" | "phone" | "details" | "gps" | "momo", string>> & UsAddressErrors & DemoCardErrors;
type Stage = "form" | "paying" | "starting" | "card";
type CardSession = { orderId: string; orderNumber: string; clientSecret: string; amount: number; testMode: boolean };
type QuoteState = { status: "idle" | "loading" | "error"; message?: string } | { status: "ok"; quote: UsQuote };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Section({ n, title, children, aside }: { n: number; title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section aria-labelledby={`step-${n}`} className="rounded-xl border border-line bg-surface p-4 shadow-card md:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={`step-${n}`} className="flex items-center gap-2.5 text-base font-bold md:text-lg">
          <span aria-hidden className="flex size-7 items-center justify-center rounded-full bg-navy text-sm text-white">{n}</span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/**
 * One-page checkout: deliver to (carried over from "Deliver to"), contact, payment. Returning
 * customers find everything filled in from their last order on this device.
 */
export function CheckoutForm({ stripeKey }: { stripeKey?: string } = {}) {
  /** US card payments through Stripe once the owner has added the keys; otherwise the test-mode simulation. */
  const CARD = US && !!stripeKey;
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("form");
  // Live cart checks pause while an order is being placed, so the cart is not changed under it.
  const { hydrated, check, payable, lines, savings, clear, updates, dismissUpdates } = useCartCheck({ live: stage === "form" });
  const { location, chosen, setLocation } = useDeliveryLocation();
  const { add } = useLocalOrders();
  const { orders, ready: ordersReady } = useOrders({ live: false });
  const last = orders[0];

  const [editingPlace, setEditingPlace] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [remind, setRemind] = useState(false);
  const [details, setDetails] = useState("");
  const [gps, setGps] = useState("");
  const [usAddress, setUsAddress] = useState<UsAddress>(EMPTY_US_ADDRESS);
  const [notOpen, setNotOpen] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>(MARKET.payments[0]!);
  const [otherMomo, setOtherMomo] = useState(false);
  const [momo, setMomo] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [payStep, setPayStep] = useState(0);
  const [card, setCard] = useState<CardSession | null>(null);
  /** Demo card (test mode without Stripe): filled with the 4242 test card, editable; only test cards pass. */
  const [demoCard, setDemoCard] = useState<DemoCard>(() => ({ number: DEMO_CARD.number, expiry: defaultExpiry(), cvc: DEMO_CARD.cvc }));
  const cardSig = useRef<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [quoteResult, setQuoteResult] = useState<{ key: string; quote?: UsQuote; error?: string } | null>(null);
  const prefilled = useRef(false);
  const DEMO = US && !CARD && method === "card";
  const demoBrand = testCard(demoCard.number)?.brand ?? "card";
  const demoLast4 = demoCard.number.replace(/\D/g, "").slice(-4);
  const checkoutKey = useRef<string | null>(null);
  const tracked = useRef(false);

  // Prefill once from the saved location and the last order on this device.
  useEffect(() => {
    if (!hydrated || !ordersReady || prefilled.current) return;
    prefilled.current = true;
    /* eslint-disable react-hooks/set-state-in-effect -- one-time prefill from browser storage */
    setDetails(location.details ?? "");
    setGps(location.digitalAddress ?? "");
    if (last) {
      setName(last.name);
      if (normalisePhone(last.phone)) setPhone(formatPhone(last.phone));
      if (MARKET.payments.includes(last.payment.method)) setMethod(last.payment.method);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [hydrated, ordersReady, last, location]);

  const quote = quoteFor(location);
  const adItems = payable.map((l) => ({ id: l.productSlug, name: l.productName, pricePesewas: l.pricePesewas, quantity: l.quantity }));
  const { subtotal, delivery, total } = orderTotals(payable, location);
  const phoneE164 = normalisePhone(phone);

  /** Optional WhatsApp permission. Saved as soon as it is given, so a reminder is possible if checkout is left; never blocks the order. */
  function saveReminder(subscribe: boolean, e164: string) {
    saveWhatsAppOptIn({ phone: e164, name, source: "checkout", subscribe, cart: lines.map((l) => ({ name: l.productName, quantity: l.quantity })) }).catch(() => { /* optional: ignore */ });
  }
  const momoE164 = otherMomo ? normaliseGhanaPhone(momo) : phoneE164;
  const network = momoE164 ? momoNetwork(momoE164) : null;
  const dropped = lines.filter((l) => l.status === "out-of-stock" || l.status === "unavailable");

  // Count the start of checkout once, when the cart has been checked.
  useEffect(() => {
    if (tracked.current || check !== "ok" || !payable.length) return;
    tracked.current = true;
    trackAd({ name: "begin_checkout", valuePesewas: String(subtotal), items: adItems });
  }, [check, payable.length, subtotal, adItems]);

  // US: shipping and sales tax come from the database (public.quote_order) once the state and ZIP are known.
  const quoteZip = US ? normaliseZip(usAddress.zip) : null;
  const quoteState = US && isUsStateCode(usAddress.state) ? usAddress.state : null;
  const quoteItems = payable.map((l) => `${l.variantId}:${l.quantity}`).join(",");
  const quoteKey = US && check === "ok" && quoteItems && quoteZip && quoteState ? `${quoteState}|${quoteZip}|${quoteItems}` : null;
  useEffect(() => {
    if (!quoteKey) return;
    const sb = ordersClient();
    if (!sb) return;
    const [state, zip, list] = quoteKey.split("|") as [string, string, string];
    const lines = list.split(",").map((x) => { const [variantId, q] = x.split(":"); return { variantId: variantId!, quantity: Number(q) }; });
    let live = true;
    const timer = setTimeout(() => {
      quoteUsOrder(sb, lines, { state, zip })
        .then((quote) => { if (live) setQuoteResult({ key: quoteKey, quote }); })
        .catch((err: unknown) => { if (live) setQuoteResult({ key: quoteKey, error: err instanceof Error ? err.message : undefined }); });
    }, 350);
    return () => { live = false; clearTimeout(timer); };
  }, [quoteKey]);
  const usQuote: QuoteState = !quoteKey ? { status: "idle" }
    : quoteResult?.key !== quoteKey ? { status: "loading" }
    : quoteResult.quote ? { status: "ok", quote: quoteResult.quote }
    : { status: "error", message: quoteResult.error };

  if (!hydrated || (check === "loading" && payable.length === 0 && lines.length > 0)) {
    return <div aria-busy className="grid gap-4 lg:grid-cols-[1fr_24rem]"><Skeleton className="h-96 w-full" /><Skeleton className="h-72 w-full" /></div>;
  }
  if (stage === "form" && !payable.length) {
    return (
      <EmptyState icon={ShoppingBag} title={lines.length ? "Nothing in your cart can be ordered" : "Your cart is empty"} action={<Button asChild><Link href={lines.length ? "/cart" : "/products"}>{lines.length ? "Review cart" : "Start shopping"}</Link></Button>}>
        {lines.length ? "The items in your cart are out of stock or no longer available." : "Add products to your cart to check out."}
      </EmptyState>
    );
  }

  function validate(): Errors {
    const e: Errors = {};
    if (US) Object.assign(e, validateUsAddress(usAddress));
    else if (!chosen) e.place = "Choose where we should deliver your order";
    if (name.trim().length < 2) e.name = "Enter the name of the person receiving the order";
    if (!phoneE164) e.phone = US ? `Enter a US phone number, e.g. ${MARKET.phone.example}` : `Enter a Ghana mobile number, e.g. ${MARKET.phone.example}`;
    if (!US && details.trim().length < 3) e.details = "Add a house number, street or landmark so the rider can find you";
    if (!US && gps.trim() && !normaliseDigitalAddress(gps)) e.gps = "Use the GhanaPost format, e.g. GA-183-8164, or leave it empty";
    if (DEMO) Object.assign(e, validateDemoCard(demoCard));
    if (method === "momo" && otherMomo && !normaliseGhanaPhone(momo)) e.momo = "Enter the Mobile Money number to charge";
    if (method === "momo" && momoE164 && !momoNetwork(momoE164)) e.momo = "This number is not on a Mobile Money network";
    return e;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const first = e.place ? document.querySelector<HTMLElement>("input[role=combobox]") : document.querySelector<HTMLElement>("[aria-invalid=true]");
      first?.focus();
      return;
    }
    if (check !== "ok") return;
    // Orders for this market are not accepted by the database yet (docs/market-transition.md).
    if (!MARKET.databaseReady) { setNotOpen(true); return; }
    const where = { ...location, ...deliveryPoint(location), details: details.trim(), digitalAddress: normaliseDigitalAddress(gps) ?? undefined };
    const sb = ordersClient();
    // US orders need the database for shipping and sales tax; without it the store is not open.
    if (US && !sb) { setNotOpen(true); return; }
    if (CARD && sb) { await startCard(sb); return; }
    if (DEMO && testCard(demoCard.number)?.outcome === "declined") {
      setSubmitError("Your card was declined (this test card always declines). Use 4242 4242 4242 4242 to see an approved payment.");
      return;
    }
    setSubmitError(null);
    setStage("paying");
    setPayStep(0);
    if (sb) {
      // Stored online: the database prices the order, takes the stock and records the payment.
      checkoutKey.current ??= crypto.randomUUID();
      try {
        const [id] = await Promise.all([
          placeDbOrder(sb, { checkoutKey: checkoutKey.current, name, phone: phoneE164!, location: where, ...(US ? { usAddress } : {}), lines: payable, method }),
          method !== "cod" ? sleep(1200).then(() => setPayStep(1)).then(() => sleep(1600)) : Promise.resolve(),
        ]);
        setPayStep(2);
        trackAd({ name: "purchase", orderId: id, valuePesewas: String(US && usQuote.status === "ok" ? usQuote.quote.total : total), items: adItems });
        if (!US) setLocation(where);
        clear();
        await sleep(500);
        router.replace(`/track?order=${id}&new=1`);
      } catch (err) {
        setStage("form");
        setSubmitError(err instanceof Error ? err.message : "We couldn't place your order. Try again.");
      }
      return;
    }
    if (method !== "cod") {
      await sleep(1200);
      setPayStep(1);
      await sleep(1600);
    }
    setPayStep(2);
    const order = createOrder({
      name,
      phone: phoneE164!,
      location: where,
      lines: payable.map(({ variantId, productSlug, productName, variantName, pricePesewas, quantity }) => ({ variantId, productSlug, productName, variantName, pricePesewas, quantity })),
      payment: { method, ...(method === "momo" && momoE164 ? { network: momoNetwork(momoE164) ?? undefined, account: formatGhanaPhone(momoE164) } : {}) },
    });
    add(order);
    trackAd({ name: "purchase", orderId: order.number, valuePesewas: order.totalPesewas, items: adItems });
    setLocation(where);
    clear();
    await sleep(500);
    router.replace(`/track?order=${order.number}&new=1`);
  }

  /** Card checkout: the server creates the order (pending) and Stripe PaymentIntent for the database total. */
  async function startCard(sb: NonNullable<ReturnType<typeof ordersClient>>) {
    setSubmitError(null);
    setStage("starting");
    try {
      await ensureSession(sb);
      const payload = {
        name: name.trim(), phone: phoneE164!,
        address: { line1: usAddress.line1.trim(), line2: usAddress.line2?.trim() || undefined, city: usAddress.city.trim(), state: usAddress.state, zip: normaliseZip(usAddress.zip) ?? usAddress.zip.trim() },
        items: payable.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      };
      // Same details → same order and payment (no duplicates); changed details → a new checkout.
      const sig = JSON.stringify(payload);
      if (cardSig.current !== sig) { cardSig.current = sig; checkoutKey.current = crypto.randomUUID(); }
      const res = await fetch("/api/checkout/stripe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, checkoutKey: checkoutKey.current }) });
      const body = (await res.json().catch(() => ({}))) as Partial<CardSession> & { status?: string; error?: string };
      if (!res.ok || !body.orderId) throw new Error(body.error ?? "We couldn't start your payment. Try again.");
      if (body.status === "paid") { await finishCard(body.orderId); return; }
      setCard(body as CardSession);
      setStage("card");
      requestAnimationFrame(() => document.getElementById("step-3")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      setStage("form");
      setSubmitError(err instanceof Error ? err.message : "We couldn't start your payment. Try again.");
    }
  }

  async function finishCard(orderId: string) {
    trackAd({ name: "purchase", orderId, valuePesewas: String(usQuote.status === "ok" ? usQuote.quote.total : subtotal), items: adItems });
    await fetch("/api/checkout/stripe/sync", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }) }).catch(() => null);
    clear();
    router.replace(`/track?order=${orderId}&new=1`);
  }

  const payLabel = CARD ? "Continue to payment" : US || !chosen || method === "cod" ? "Place order" : `Pay ${formatMoney(total)}`;
  const invalid = (k: keyof Errors) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `err-${k}` } : {});

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 pb-24 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-6 lg:pb-0">
      <div className="min-w-0 space-y-4">
        {notOpen ? <Notice tone="info" role="status" title="Online ordering opens soon">Thanks for your interest. We&apos;re not taking orders on the website yet, and nothing has been charged.</Notice> : null}
        {submitError ? <Notice tone="warning" role="alert" title={"Your order wasn't placed"}>{submitError} You haven&apos;t been charged.</Notice> : null}
        {check === "error" ? <Notice tone="warning" role="alert" title="We couldn't check current prices">Check your connection, then try again.</Notice> : null}
        <CartUpdates updates={updates} onDismiss={dismissUpdates} />
        {dropped.length && stage !== "form" ? <Notice tone="warning" role="status" title="Some items can't be ordered">{dropped.map((l) => l.productName).join(", ")}: out of stock or unavailable, not included.</Notice> : null}

        <fieldset disabled={stage === "card" || stage === "starting"} className="min-w-0 space-y-4 disabled:opacity-70">
        {US ? (
          <Section n={1} title="Shipping address">
            <UsAddressFields value={usAddress} onChange={(next) => { setUsAddress(next); setNotOpen(false); }} errors={errors} />
          </Section>
        ) : (
        <Section n={1} title="Where should we deliver?" aside={!editingPlace && chosen ? <button type="button" onClick={() => setEditingPlace(true)} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent-700 hover:underline"><Pencil aria-hidden className="size-4" /> Change</button> : null}>
          {editingPlace || !chosen ? (
            <div className="mb-4">
              <LocationSearch autoFocus={editingPlace} onSelect={(l) => { setLocation({ ...l, details: undefined, digitalAddress: undefined }); if (l.details) setDetails(l.details); setEditingPlace(false); setErrors((e) => ({ ...e, place: undefined })); }} />
              {errors.place ? <FieldError id="err-place">{errors.place}</FieldError> : <FieldHint>Type your town or area, or use your current location. We show the delivery fee straight away.</FieldHint>}
              {chosen ? <button type="button" onClick={() => setEditingPlace(false)} className="mt-1 text-sm text-muted hover:underline">Keep {location.place}</button> : null}
            </div>
          ) : (
            <div className="mb-4 flex items-start gap-3 rounded-lg bg-canvas p-3" data-testid="deliver-to-summary">
              <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-navy" />
              <div className="min-w-0 text-sm">
                <p className="font-semibold text-navy">{formatLocation(location)}</p>
                <p className="text-muted">
                  Delivery {formatMoney(delivery)} · arrives in {quote.days[0]}–{quote.days[1]} days
                </p>
              </div>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]">
            <div>
              <Label htmlFor="details">House number, street or landmark</Label>
              <Input id="details" value={details} onChange={(e) => setDetails(e.target.value)} autoComplete="street-address" placeholder="e.g. 12 Lagos Avenue, near Shell" maxLength={200} {...invalid("details")} />
              {errors.details ? <FieldError id="err-details">{errors.details}</FieldError> : null}
            </div>
            <div>
              <Label htmlFor="gps">GhanaPost GPS <span className="font-normal text-muted">(optional)</span></Label>
              <Input id="gps" value={gps} onChange={(e) => setGps(e.target.value)} onBlur={() => { const n = normaliseDigitalAddress(gps); if (n) setGps(n); }} placeholder="GA-183-8164" autoCapitalize="characters" maxLength={14} {...invalid("gps")} />
              {errors.gps ? <FieldError id="err-gps">{errors.gps}</FieldError> : null}
            </div>
          </div>
        </Section>
        )}

        <Section n={2} title="Your details">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">Full name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} {...invalid("name")} />
              {errors.name ? <FieldError id="err-name">{errors.name}</FieldError> : null}
            </div>
            <div>
              <Label htmlFor="phone">Phone number</Label>
              <div className="relative">
                <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted">{MARKET.phone.prefix}</span>
                <Input id="phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} onBlur={() => { if (phoneE164) { setPhone(formatPhone(phoneE164)); if (remind) saveReminder(true, phoneE164); } }} autoComplete="tel-national" placeholder={MARKET.phone.placeholder} className={US ? "pl-9" : "pl-14"} maxLength={16} {...invalid("phone")} />
              </div>
              {errors.phone ? <FieldError id="err-phone">{errors.phone}</FieldError> : <FieldHint>{US ? "For delivery updates about this order." : "The rider calls this number on delivery."}</FieldHint>}
            </div>
            {MARKET.databaseReady && MARKET.whatsAppSignUp ? (
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line p-3 sm:col-span-2 has-focus-visible:ring-2 has-focus-visible:ring-navy">
              <input
                type="checkbox"
                checked={remind}
                onChange={(e) => { setRemind(e.target.checked); if (phoneE164) saveReminder(e.target.checked, phoneE164); }}
                className="mt-0.5 size-5 shrink-0 accent-navy"
              />
              <span className="text-sm">
                <span className="block font-semibold text-navy">Send me deals and reminders on WhatsApp</span>
                <span className="block text-muted">Including a friendly reminder if I don&apos;t finish this order. Reply STOP any time.</span>
              </span>
            </label>
            ) : null}
          </div>
        </Section>

        </fieldset>

        <Section n={3} title="Payment">
          <fieldset>
            <legend className="sr-only">Payment method</legend>
            <div className={cn("grid gap-2", METHODS.length > 1 && "sm:grid-cols-3")}>
              {METHODS.map(({ id, label, hint, Icon }) => (
                <label key={id} className={cn("flex min-h-16 cursor-pointer items-center gap-3 rounded-lg border p-3 has-focus-visible:ring-2 has-focus-visible:ring-navy", method === id ? "border-navy bg-navy-50" : "border-line hover:border-navy/50")}>
                  <input type="radio" name="method" value={id} checked={method === id} onChange={() => setMethod(id)} className="sr-only" />
                  <Icon aria-hidden className="size-6 shrink-0 text-navy" strokeWidth={1.6} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-navy">{label}</span>
                    <span className="block text-xs text-muted">{hint}</span>
                  </span>
                  {method === id ? <Check aria-hidden className="size-4 shrink-0 text-accent-600" /> : null}
                </label>
              ))}
            </div>
          </fieldset>
          {method === "momo" ? (
            <div className="mt-4 rounded-lg bg-canvas p-3 text-sm">
              {otherMomo ? (
                <div>
                  <Label htmlFor="momo">Mobile Money number</Label>
                  <Input id="momo" type="tel" inputMode="tel" value={momo} onChange={(e) => setMomo(e.target.value)} autoComplete="off" placeholder="024 123 4567" maxLength={16} {...invalid("momo")} />
                </div>
              ) : (
                <p>We&apos;ll send a payment prompt to <strong className="text-navy">{phoneE164 ? formatGhanaPhone(phoneE164) : "your phone number"}</strong>{network ? <> ({network} MoMo)</> : null}.</p>
              )}
              {errors.momo ? <FieldError id="err-momo">{errors.momo}</FieldError> : null}
              <button type="button" className="mt-1 min-h-9 text-sm font-semibold text-navy underline" onClick={() => setOtherMomo((v) => !v)}>{otherMomo ? "Use my phone number" : "Use a different number"}</button>
            </div>
          ) : CARD && stage === "card" && card ? (
            <div className="mt-4">
              <CardPayment publishableKey={stripeKey!} clientSecret={card.clientSecret} orderId={card.orderId} orderNumber={card.orderNumber} amountLabel={formatMoney(BigInt(card.amount))} testMode={card.testMode} onPaid={() => finishCard(card.orderId)} />
              <button type="button" onClick={() => setStage("form")} className="mt-3 min-h-11 text-sm font-semibold text-navy underline">Change address or details</button>
            </div>
          ) : CARD ? (
            <p className="mt-4 rounded-lg bg-canvas p-3 text-sm">Pay by card, Apple Pay, Google Pay or Link in the next step. Payments are processed securely by Stripe; we never see your card number.</p>
          ) : method === "card" ? (
            US ? (
              <DemoCardFields value={demoCard} onChange={setDemoCard} errors={errors} />
            ) : (
              <p className="mt-4 rounded-lg bg-canvas p-3 text-sm">You&apos;ll confirm the payment on your bank&apos;s secure page. {SITE.shortName} never sees your card number.</p>
            )
          ) : (
            <p className="mt-4 rounded-lg bg-canvas p-3 text-sm">Pay {formatMoney(total)} in cash or Mobile Money when the rider arrives.</p>
          )}
        </Section>
      </div>

      <aside aria-labelledby="summary" className="rounded-xl border border-line bg-surface p-4 shadow-card md:p-5 lg:sticky lg:top-24">
        <h2 id="summary" className="text-lg font-bold">Order summary</h2>
        <ul className="mt-3 divide-y divide-line text-sm">
          {payable.map((l) => (
            <li key={l.variantId} className="flex justify-between gap-3 py-2">
              <span className="min-w-0"><span className="block truncate font-medium text-ink">{l.productName}</span><span className="text-muted">{l.variantName} × {l.quantity}</span></span>
              <span className="shrink-0 font-semibold">{formatMoney(lineTotal(l.pricePesewas, l.quantity))}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-2 border-t border-line pt-3 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
          {savings > 0n ? <div className="flex justify-between font-semibold text-danger"><dt>You save</dt><dd>{formatMoney(savings)}</dd></div> : null}
          {US ? (
            <>
              <div className="flex justify-between"><dt>Shipping</dt><dd>{usQuote.status === "ok" ? formatMoney(usQuote.quote.shipping) : <span className="text-muted">{usQuote.status === "loading" ? "Calculating…" : usQuote.status === "error" ? "—" : "Enter address"}</span>}</dd></div>
              <div className="flex justify-between"><dt>Sales tax{quoteState === "NY" ? <span className="text-muted"> (New York)</span> : null}</dt><dd>{usQuote.status === "ok" ? formatMoney(usQuote.quote.tax) : <span className="text-muted">{usQuote.status === "loading" ? "Calculating…" : usQuote.status === "error" ? "—" : "Enter address"}</span>}</dd></div>
              {usQuote.status === "error" ? <p role="alert" className="text-xs text-danger">{usQuote.message ?? "We couldn't calculate shipping. Check the address and try again."}</p> : null}
              <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>{usQuote.status === "ok" ? "Total" : "Estimated total"}</dt><dd data-testid="checkout-total">{formatMoney(usQuote.status === "ok" ? usQuote.quote.total : subtotal)}</dd></div>
            </>
          ) : (
            <>
              <div className="flex justify-between"><dt>Delivery{chosen ? <span className="text-muted"> to {location.place}</span> : null}</dt><dd>{chosen ? formatMoney(delivery) : <span className="text-muted">Choose address</span>}</dd></div>
              <p className="text-xs text-muted">Priced by distance, like a ride fare.</p>
              <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total</dt><dd data-testid="checkout-total">{formatMoney(chosen ? total : subtotal)}</dd></div>
            </>
          )}
        </dl>
        <p className="mt-4 text-xs text-muted">{CARD ? <>Shipping and tax are calculated from your address. Your order is confirmed the moment Stripe confirms your payment, and you can track it to your door.</> : US && MARKET.databaseReady ? <>Shipping and tax are calculated from your address. You can track your order step by step to your door.</> : <>You can follow your order step by step to your door.</>}</p>
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-raised lg:static lg:mt-4 lg:border-0 lg:p-0 lg:shadow-none">
          {stage === "card" ? (
            <Button type="button" size="lg" className="w-full" onClick={() => document.getElementById("step-3")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
              <Lock aria-hidden /> Pay {card ? formatMoney(BigInt(card.amount)) : ""} below
            </Button>
          ) : (
            <Button type="submit" size="lg" className="w-full" disabled={check !== "ok" || stage !== "form"}>
              {stage === "starting" ? <LoaderCircle aria-hidden className="animate-spin" /> : <Lock aria-hidden />} {stage === "starting" ? "Preparing secure payment…" : payLabel}
            </Button>
          )}
        </div>
      </aside>

      {stage === "paying" ? (
        <div role="dialog" aria-modal="true" aria-labelledby="paying-title" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-surface p-6 text-center shadow-raised">
            {payStep < 2 ? <LoaderCircle aria-hidden className="mx-auto size-10 animate-spin text-navy" /> : <Check aria-hidden className="mx-auto size-10 rounded-full bg-success p-2 text-white" />}
            <h2 id="paying-title" className="mt-4 text-lg font-bold" aria-live="polite">
              {payStep === 2 ? (method === "cod" ? "Order placed" : DEMO ? "Payment approved" : "Payment received") : method === "momo" ? "Confirming your Mobile Money payment…" : DEMO ? (payStep === 0 ? "Contacting the card network…" : `Authorizing ${demoBrand} ending ${demoLast4}…`) : "Confirming your card payment…"}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {payStep === 2 ? "Opening your order…" : "This takes a few seconds."}
            </p>
          </div>
        </div>
      ) : null}
    </form>
  );
}
