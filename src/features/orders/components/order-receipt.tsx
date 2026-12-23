import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { SITE } from "@/config/site";
import { US_RETURNS, US_WARRANTY } from "@/config/us-policies";
import { MARKET } from "@/config/market";
import { cn } from "@/lib/cn";
import { formatMoney, lineTotal } from "@/lib/money/format";
import { formatStoreDate } from "@/lib/time/format";
import type { LocalOrder, Progress } from "../local-orders";
import { receiptSummary } from "../receipt";

/**
 * The one receipt (HUG_CHOICE_DESIGN_CONSTITUTION.md section 14): the receipt page, the private
 * order link, the account order page and print (letter or 80 mm) all render this component, from
 * receipt.ts. The logo is the approved file. `address`: "full" for the customer, "city" for the
 * private link (no street or phone). `qr` and `actions` are supplied by the page.
 */
export function OrderReceipt({ order, paymentState, address = "full", qr, actions, className }: {
  order: LocalOrder; paymentState: Progress["payment"]; address?: "full" | "city"; qr?: React.ReactNode; actions?: React.ReactNode; className?: string;
}) {
  const s = receiptSummary(order, paymentState);
  const paid = paymentState === "paid";
  return (
    <article data-receipt aria-labelledby="receipt-title" className={cn("receipt rounded-xl border border-line bg-surface p-4 text-sm shadow-card md:p-6", className)}>
      <header className="flex items-start justify-between gap-3 border-b border-line pb-3">
        <Image src={BRAND.logo.src} alt={SITE.name} width={BRAND.logo.width} height={BRAND.logo.height} unoptimized className="receipt-logo h-12 w-auto" />
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", paid ? "bg-success-50 text-success" : paymentState === "refunded" ? "bg-navy-50 text-navy" : "bg-warning-50 text-warning")} data-testid="receipt-status">{s.status}</span>
      </header>

      <h2 id="receipt-title" className="mt-3 text-lg font-bold">Receipt</h2>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 text-xs">
        {s.receiptNo ? <><dt className="text-muted">Receipt</dt><dd className="text-right font-semibold" data-testid="receipt-number">{s.receiptNo}</dd></> : null}
        <dt className="text-muted">Order</dt><dd className="text-right">{order.number}</dd>
        <dt className="text-muted">Date</dt><dd className="text-right">{formatStoreDate(order.createdAt, true)}</dd>
        <dt className="text-muted">Sold by</dt><dd className="text-right">{SITE.legalName}</dd>
      </dl>

      <ul className="mt-3 divide-y divide-line border-t border-line">
        {order.lines.map((l) => (
          <li key={l.variantId} className="flex justify-between gap-3 py-2">
            <span className="min-w-0">
              {l.productSlug ? <Link href={`/products/${l.productSlug}`} className="block font-medium text-ink hover:underline">{l.productName}</Link> : <span className="block font-medium text-ink">{l.productName}</span>}
              <span className="text-xs text-muted">{l.variantName} · Qty {l.quantity}{l.quantity > 1 ? ` × ${formatMoney(l.pricePesewas)}` : ""}</span>
            </span>
            <span className="shrink-0">{formatMoney(lineTotal(l.pricePesewas, l.quantity))}</span>
          </li>
        ))}
      </ul>

      <dl className="space-y-1 border-t border-line pt-2">
        {s.rows.map((r) => <div key={r.label} className="flex justify-between"><dt className="text-muted">{r.label}</dt><dd>{r.free ? "Free" : formatMoney(r.cents)}</dd></div>)}
        <div className="flex justify-between border-t border-line pt-1.5 text-base font-bold"><dt>{s.totalLabel}</dt><dd data-testid="receipt-total">{formatMoney(s.total)}</dd></div>
        <div className="flex justify-between gap-3 text-xs text-muted"><dt>Payment</dt><dd className="text-right">{s.payment} · {MARKET.currency}</dd></div>
        {order.payment.reference ? <div className="flex justify-between gap-3 text-xs text-muted"><dt>Reference</dt><dd className="text-right break-all">{order.payment.reference}</dd></div> : null}
      </dl>

      <div className="mt-3 border-t border-line pt-2 text-xs">
        <p className="font-semibold text-navy">Delivering to</p>
        {address === "full" ? (
          <address className="not-italic text-muted"><span className="block">{order.name}</span><span className="block">{order.location.details}</span><span className="block">{[order.location.city, order.location.region].filter(Boolean).join(", ")}</span></address>
        ) : <p className="text-muted">{[order.location.city, order.location.region.split(" ")[0]].filter(Boolean).join(", ")}</p>}
      </div>

      {qr ? (
        <div className="mt-3 flex items-center gap-3 border-t border-line pt-3">
          {qr}
          <p className="text-xs text-muted"><span className="block font-semibold text-ink">Track your order</span>Scan or tap. The link opens only this order&apos;s status and receipt.</p>
        </div>
      ) : null}

      {actions ? <div className="mt-4 print:hidden">{actions}</div> : null}

      <footer className="mt-4 border-t border-line pt-2 text-[11px] leading-snug text-muted">
        {SITE.legalName} · {SITE.email}
        {MARKET.id === "us" ? <> · {US_RETURNS.days}-day returns (see policy) · {US_WARRANTY.years}-year warranty. Keep this receipt for warranty claims.</> : null}
      </footer>
    </article>
  );
}
