import { IconExternal, IconSuccess } from "@/components/ui/icons";
import { LOCALE, TIME_ZONE } from "@/config/locale";
import { formatLocation } from "@/features/delivery/location";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money/format";
import { carrierFor, type Carrier } from "../carrier";
import type { LocalOrder, Progress } from "../local-orders";
import { PAYMENT_STATE_LABEL } from "../receipt";
import { CUSTOMER_STATUS_LABEL } from "../status";

const time = (d: Date) => d.toLocaleTimeString(LOCALE, { hour: "numeric", minute: "2-digit", timeZone: TIME_ZONE });
const day = (d: Date) => d.toLocaleDateString(LOCALE, { weekday: "short", month: "short", day: "numeric", timeZone: TIME_ZONE });

/** The six stages of the timeline and the recorded steps (local-orders.ts) behind each. */
const STAGES = [
  { label: "Ordered", key: "placed" },
  { label: "Preparing", key: "processing" },
  { label: "Shipped", key: "shipped" },
  { label: "In transit", key: "transit" },
  { label: "Out for delivery", key: "out" },
  { label: "Delivered", key: "delivered" },
] as const;

type Update = { text: string; at: Date };

/**
 * Order tracking (HUG_CHOICE_DESIGN_CONSTITUTION.md section 14, revision 5, owner 2026-12-25):
 * a delivery summary (order, status, estimate, destination, shipping company), then a vertical
 * timeline Ordered → Preparing → Shipped → In transit → Out for delivery → Delivered with every
 * recorded update under its stage. Fulfilment updates come from ESPR's order record; the shipping
 * company is named only when the tracking number identifies it (carrier.ts), and carrier scans stay
 * on the carrier's own tracking page. No times, places or carriers are invented.
 */
export function OrderTracking({ order, progress: p }: { order: LocalOrder; progress: Progress }) {
  const cancelled = p.status === "cancelled";
  const tracking = order.db?.trackingNumber ?? null;
  const carrier = carrierFor(tracking, order.db?.carrier);
  const stepOf = (key: string) => p.steps.find((s) => s.key === key);

  // Recorded updates per stage: every matching event for orders stored online, else the step itself.
  const updates = (key: string, label: string): Update[] => {
    const s = stepOf(key);
    if (!s?.done || !s.at) return [];
    if (key === "placed") {
      const paid = stepOf("paid");
      return paid?.done && paid.at ? [{ text: paid.label, at: paid.at }] : [];
    }
    const list = order.db
      ? order.db.events.filter((e) => stageOfEvent(e.description) === key).map((e) => ({ text: e.description.replace(/\. Tracking number .*$/, ""), at: new Date(e.at) }))
      : [];
    return list.filter((u) => u.text !== label && u.text !== "Shipped").sort((a, b) => b.at.getTime() - a.at.getTime());
  };

  const recorded = STAGES.map((st) => !!stepOf(st.key)?.done);
  const lastDone = recorded.lastIndexOf(true);
  const stages = STAGES.map((st, i) => {
    const s = stepOf(st.key);
    // A stage before the latest recorded one has been passed, even when no update was recorded for it.
    const done = !(cancelled && !recorded[i]) && i <= lastDone;
    return { ...st, done, at: s?.done ? s.at : null, updates: updates(st.key, st.label) };
  });
  const current = cancelled || p.status === "pending" || p.status === "delivered" ? -1 : lastDone + 1;

  const headline = cancelled ? "Cancelled"
    : p.status === "delivered" ? "Delivered"
    : p.status === "pending" ? "Waiting for payment"
    : `Arriving ${day(p.eta[0])} – ${day(p.eta[1])}`;
  const shippedYet = !!stepOf("shipped")?.done;

  return (
    <section id="tracking" aria-labelledby="tracking-title" className="scroll-mt-24 rounded-xl border border-line bg-surface p-4 shadow-card md:p-5">
      <p className="text-xs text-muted">Order {order.number} · Placed {day(new Date(order.createdAt))}</p>
      <h2 id="tracking-title" className="mt-0.5 text-xl font-bold md:text-2xl" data-testid="tracking-headline">{headline}</h2>
      {cancelled ? (
        <p className="text-sm text-muted">{p.payment === "refunded" ? `Refund of ${formatMoney(order.totalPesewas)} issued to your original payment method.` : "Nothing was charged."}</p>
      ) : p.status === "pending" ? (
        <p className="text-sm text-muted">Shipping starts as soon as your payment is confirmed.</p>
      ) : null}

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg bg-canvas p-3 text-sm sm:grid-cols-4" data-testid="delivery-summary">
        <div><dt className="text-xs text-muted">Status</dt><dd className="font-semibold text-ink">{CUSTOMER_STATUS_LABEL[p.status]}</dd></div>
        <div>
          <dt className="text-xs text-muted">{p.status === "delivered" ? "Delivered" : "Estimated delivery"}</dt>
          <dd className="font-semibold text-ink">{p.status === "delivered" ? (stepOf("delivered")?.at ? day(stepOf("delivered")!.at!) : "Delivered") : cancelled ? "—" : `${day(p.eta[0])} – ${day(p.eta[1])}`}</dd>
        </div>
        <div className="min-w-0"><dt className="text-xs text-muted">Delivering to</dt><dd className="truncate font-semibold text-ink">{formatLocation(order.location)}</dd></div>
        <div className="min-w-0">
          <dt className="text-xs text-muted">Shipping company</dt>
          <dd className="flex items-center gap-1.5 font-semibold text-ink" data-testid="carrier">{carrier ? <><CarrierLogo carrier={carrier} />{carrier.name}</> : shippedYet ? "Not confirmed yet" : "Assigned when it ships"}</dd>
        </div>
      </dl>
      {tracking ? (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span>Tracking number <strong className="font-mono text-navy" data-testid="tracking-number">{tracking}</strong></span>
          {carrier ? <a href={carrier.trackUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-navy hover:underline" data-testid="carrier-link">Track with {carrier.name} <IconExternal aria-hidden className="size-3.5" /></a> : null}
        </p>
      ) : null}

      <ol className="mt-4" aria-label="Order progress" data-testid="tracking-timeline">
        {stages.map((st, i) => {
          const isCurrent = i === current;
          const last = i === stages.length - 1 && !cancelled;
          return (
            <li key={st.key} className="relative flex gap-3 pb-4 last:pb-0" aria-current={isCurrent ? "step" : undefined}>
              {!last ? <span aria-hidden className={cn("absolute top-6 bottom-0 left-3 w-0.5 -translate-x-1/2", stages[i + 1]?.done ? "bg-success" : "bg-line")} /> : null}
              {st.done ? <IconSuccess aria-hidden className="relative size-6 shrink-0 fill-success text-white" />
                : <span aria-hidden className={cn("relative mt-0.5 size-5 shrink-0 rounded-full border-2 bg-surface mx-0.5", isCurrent ? "border-navy ring-4 ring-navy/15" : "border-line")} />}
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm leading-6", st.done ? "font-semibold text-ink" : isCurrent ? "font-semibold text-navy" : "text-muted")}>
                  {st.label}<span className="sr-only">{st.done ? " (done)" : isCurrent ? " (next)" : " (not yet)"}</span>
                  {st.at ? <span className="ml-2 text-xs font-normal text-muted">{day(st.at)}, {time(st.at)}</span> : null}
                  {!st.done && st.key === "delivered" && !cancelled && p.status !== "pending" ? <span className="ml-2 text-xs font-normal text-muted">Est. {day(p.eta[1])}</span> : null}
                </p>
                {st.key === "shipped" && st.done && carrier ? <p className="flex items-center gap-1.5 text-xs text-muted"><CarrierLogo carrier={carrier} small />Handed to {carrier.name}</p> : null}
                {st.updates.length ? (
                  <ul className="mt-0.5 space-y-0.5 text-xs text-muted">
                    {st.updates.map((u) => <li key={`${u.text}-${u.at.getTime()}`}><span className="text-ink">{u.text}</span> · {day(u.at)}, {time(u.at)}</li>)}
                  </ul>
                ) : null}
              </div>
            </li>
          );
        })}
        {cancelled ? (
          <li className="relative flex gap-3">
            <span aria-hidden className="relative mx-0.5 mt-0.5 size-5 shrink-0 rounded-full border-2 border-danger bg-danger/10" />
            <p className="text-sm leading-6 font-semibold text-danger">Cancelled{order.cancelledAt ? <span className="ml-2 text-xs font-normal text-muted">{day(new Date(order.cancelledAt))}, {time(new Date(order.cancelledAt))}</span> : null}</p>
          </li>
        ) : null}
      </ol>

      <dl className="mt-4 flex flex-wrap gap-2 text-xs" data-testid="order-statuses">
        <div className="rounded-full bg-canvas px-2.5 py-1"><dt className="inline text-muted">Payment: </dt><dd className="inline font-semibold">{PAYMENT_STATE_LABEL[p.payment]}</dd></div>
        <div className="rounded-full bg-canvas px-2.5 py-1"><dt className="inline text-muted">Fulfilment: </dt><dd className="inline font-semibold">{CUSTOMER_STATUS_LABEL[p.status]}</dd></div>
        {p.payment === "refunded" ? <div className="rounded-full bg-canvas px-2.5 py-1"><dt className="inline text-muted">Refund: </dt><dd className="inline font-semibold">Issued</dd></div> : null}
      </dl>
      <p className="mt-2 text-xs text-muted">ESPR confirms when your order is prepared and shipped. {carrier ? `Scans from ${carrier.name} are on ${carrier.name}'s tracking page.` : "Carrier scans are shown on the carrier's tracking page once it's assigned."}</p>
    </section>
  );
}

/** The carrier's logo beside its name (the name carries the meaning, so the image is decorative). */
export function CarrierLogo({ carrier, small }: { carrier: Carrier; small?: boolean }) {
  const h = small ? 16 : 20;
  const w = Math.min(Math.round(h * LOGO_RATIO[carrier.id]), small ? 72 : 96);
  // eslint-disable-next-line @next/next/no-img-element -- tiny static SVG, no optimisation needed
  return <img src={carrier.logo} alt="" aria-hidden width={w} height={h} className="shrink-0 object-contain" style={{ width: w, height: h }} data-testid="carrier-logo" />;
}

/** Width to height of each logo file (viewBox cropped to the mark). */
const LOGO_RATIO: Record<Carrier["id"], number> = { ups: 0.84, usps: 1.6, fedex: 3.33, dhl: 4.53 };

/** Which stage a stored event belongs to (descriptions written by private.espr_progress_orders). */
function stageOfEvent(description: string): string | null {
  if (description.startsWith("Being prepared")) return "processing";
  if (description.startsWith("Shipped")) return "shipped";
  if (description.startsWith("In transit")) return "transit";
  if (description.startsWith("Out for delivery")) return "out";
  if (description.startsWith("Delivered")) return "delivered";
  return null;
}
