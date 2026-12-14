import { IconExpand, IconSuccess } from "@/components/ui/icons";
import { LOCALE, TIME_ZONE } from "@/config/locale";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money/format";
import type { LocalOrder, Progress } from "../local-orders";
import { PAYMENT_STATE_LABEL } from "../receipt";
import { CUSTOMER_STATUS_LABEL } from "../status";

const time = (d: Date) => d.toLocaleTimeString(LOCALE, { hour: "numeric", minute: "2-digit", timeZone: TIME_ZONE });
const day = (d: Date) => d.toLocaleDateString(LOCALE, { weekday: "short", month: "short", day: "numeric", timeZone: TIME_ZONE });

/**
 * Order tracking (HUG_CHOICE_DESIGN_CONSTITUTION.md section 14): where the order is now, four
 * milestones, payment, fulfilment and refund shown separately, and every recorded update behind
 * "All updates". Only recorded events and the policy's delivery window are shown, never a guess.
 */
export function OrderTracking({ order, progress: p }: { order: LocalOrder; progress: Progress }) {
  const step = (...keys: string[]) => p.steps.find((s) => keys.includes(s.key) && s.done);
  const shipped = step("shipped");
  // Orders stored online record "In transit" and "Out for delivery"; device-only orders go straight from shipped to delivered.
  const transit = p.steps.some((s) => s.key === "transit") ? step("transit", "out") : shipped;
  const milestones = [
    { label: "Ordered", at: p.steps[0]?.at ?? null, done: true },
    { label: "Shipped", at: shipped?.at ?? null, done: !!shipped },
    { label: "In transit", at: transit?.at ?? null, done: !!transit },
    { label: "Delivered", at: step("delivered")?.at ?? null, done: !!step("delivered") },
  ];
  const cancelled = p.status === "cancelled";
  const history = [
    ...p.steps.filter((s) => s.done && s.at).map((s) => ({ key: s.key, label: s.label, at: s.at!, detail: s.detail })),
    ...(cancelled && order.cancelledAt ? [{ key: "cancelled", label: "Cancelled", at: new Date(order.cancelledAt), detail: undefined }] : []),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  const headline = cancelled ? "Cancelled"
    : p.status === "delivered" ? "Delivered"
    : p.status === "pending" ? "Waiting for payment"
    : `Arriving ${day(p.eta[0])} – ${day(p.eta[1])}`;

  return (
    <section id="tracking" aria-labelledby="tracking-title" className="scroll-mt-24 rounded-xl border border-line bg-surface p-4 shadow-card md:p-5">
      <p className="text-xs text-muted">Order {order.number} · Placed {day(new Date(order.createdAt))}</p>
      <h2 id="tracking-title" className="mt-0.5 text-xl font-bold md:text-2xl" data-testid="tracking-headline">{headline}</h2>
      {cancelled ? (
        <p className="text-sm text-muted">{p.payment === "refunded" ? `Refund of ${formatMoney(order.totalPesewas)} issued to your original payment method.` : "Nothing was charged."}</p>
      ) : p.status === "pending" ? (
        <p className="text-sm text-muted">Shipping starts as soon as your payment is confirmed.</p>
      ) : p.status !== "delivered" ? (
        <p className="text-sm text-muted">{CUSTOMER_STATUS_LABEL[p.status]} · estimate from our shipping policy</p>
      ) : null}
      {order.db?.trackingNumber ? <p className="mt-1 text-sm">Tracking number <strong className="font-mono text-navy" data-testid="tracking-number">{order.db.trackingNumber}</strong></p> : null}

      <ol className="mt-4 grid grid-cols-4" aria-label="Order progress">
        {milestones.map((m, i) => (
          <li key={m.label} className="relative flex flex-col items-center gap-1 text-center">
            {i > 0 ? <span aria-hidden className={cn("absolute top-3 right-1/2 -left-1/2 h-0.5", m.done && !cancelled ? "bg-success" : "bg-line")} /> : null}
            {m.done && !(cancelled && i > 0) ? <IconSuccess aria-hidden className="relative size-6 fill-success text-white" />
              : <span aria-hidden className={cn("relative size-6 rounded-full border-2 bg-surface", cancelled ? "border-danger" : "border-line")} />}
            <span className={cn("text-xs leading-tight", m.done ? "font-semibold text-ink" : "text-muted")}>{m.label}<span className="sr-only">{m.done ? " (done)" : " (not yet)"}</span></span>
            <span className="text-[11px] text-muted">{m.at ? day(m.at) : i === 3 && !cancelled && p.status !== "pending" ? `Est. ${day(p.eta[1])}` : ""}</span>
          </li>
        ))}
      </ol>

      <dl className="mt-4 flex flex-wrap gap-2 text-xs" data-testid="order-statuses">
        <div className="rounded-full bg-canvas px-2.5 py-1"><dt className="inline text-muted">Payment: </dt><dd className="inline font-semibold">{PAYMENT_STATE_LABEL[p.payment]}</dd></div>
        <div className="rounded-full bg-canvas px-2.5 py-1"><dt className="inline text-muted">Fulfilment: </dt><dd className="inline font-semibold">{CUSTOMER_STATUS_LABEL[p.status]}</dd></div>
        {p.payment === "refunded" ? <div className="rounded-full bg-canvas px-2.5 py-1"><dt className="inline text-muted">Refund: </dt><dd className="inline font-semibold">Issued</dd></div> : null}
      </dl>

      {history.length ? (
        <details className="group mt-4 rounded-lg border border-line" data-testid="order-history">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3 text-sm font-semibold text-navy [&::-webkit-details-marker]:hidden">
            All updates ({history.length}) <IconExpand aria-hidden className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <ol className="space-y-2 border-t border-line p-3 text-sm">
            {history.map((h) => (
              <li key={`${h.key}-${h.at.getTime()}`}>
                <p className="font-medium text-ink">{h.label}</p>
                <p className="text-xs text-muted">{day(h.at)}, {time(h.at)}{h.detail ? ` · ${h.detail}` : ""}</p>
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </section>
  );
}
