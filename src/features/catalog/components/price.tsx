"use client";
import { formatMoney } from "@/lib/money/format";
import { cn } from "@/lib/cn";
import { discountOf } from "../pricing";
import { useLocalAmount } from "@/components/shared/local-price";

/**
 * Selling price in bold navy with the verified original price beside it, smaller, grey and struck
 * through (DESIGN_SYSTEM.md "Prices and discounts"). The original appears only for a genuine
 * discount (`discountOf`); otherwise the regular price stands alone. Used on cards, product pages
 * and Quick View so every price looks the same.
 */
export function PriceTag({ pesewas, compareAtPesewas, from, size = "card", tone, className }: { pesewas: string; compareAtPesewas?: string | null; from?: boolean; size?: "card" | "detail"; tone?: "sale"; className?: string }) {
  const discount = discountOf(pesewas, compareAtPesewas);
  const detail = size === "detail";
  // In the visitor's currency (approximate) when known; the real, charged price stays beside it.
  const local = useLocalAmount(pesewas);
  const main = (
    <span className={cn("font-extrabold tabular-nums", tone === "sale" ? "text-accent-700" : "text-navy", detail ? "text-2xl md:text-3xl" : "text-lg leading-7 md:text-xl")} data-testid={local ? "local-price" : undefined}>
      {discount ? <span className="sr-only">Now </span> : null}{local ? <><span className="sr-only">about </span>{local}</> : formatMoney(pesewas)}
    </span>
  );
  const fromLabel = from ? <span className={cn("font-medium text-muted", detail ? "text-sm" : "text-xs md:text-sm")}>from</span> : null;
  const charged = local ? <span className={cn("font-semibold text-muted tabular-nums", detail ? "text-sm md:text-base" : "text-xs md:text-sm")}>{formatMoney(pesewas)}</span> : null;
  if (tone === "sale" && !detail) {
    // Product cards: the price on one line and the charged/original price on a second, always reserved,
    // so stock and buttons line up across a row whatever the amounts.
    return (
      <div className={cn("flex flex-col", className)}>
        <p className="flex items-baseline gap-x-1.5 whitespace-nowrap">{fromLabel}{main}</p>
        <p className="flex min-h-4 items-baseline gap-x-1.5 text-xs leading-4 whitespace-nowrap">{charged}<WasPrice pesewas={pesewas} compareAtPesewas={compareAtPesewas} className="text-xs md:text-sm" /></p>
      </div>
    );
  }
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      {fromLabel}{main}{charged}
      <WasPrice pesewas={pesewas} compareAtPesewas={compareAtPesewas} className={detail ? "text-base md:text-lg" : "text-xs md:text-sm"} />
    </p>
  );
}

/** Just the struck-through original price (cart lines); nothing without a genuine discount. */
export function WasPrice({ pesewas, compareAtPesewas, className }: { pesewas: string; compareAtPesewas?: string | null; className?: string }) {
  const discount = discountOf(pesewas, compareAtPesewas);
  const local = useLocalAmount(discount?.comparePesewas ?? 0);
  if (!discount) return null;
  return <s className={cn("text-muted tabular-nums", className)}><span className="sr-only">Was </span>{local ?? formatMoney(discount.comparePesewas)}</s>;
}

/** "You save $20.00 (20%)" under a product-page price; nothing without a genuine discount. */
export function SavingsNote({ pesewas, compareAtPesewas, className }: { pesewas: string; compareAtPesewas?: string | null; className?: string }) {
  const discount = discountOf(pesewas, compareAtPesewas);
  const local = useLocalAmount(discount?.savingsPesewas ?? 0);
  if (!discount) return null;
  return <p className={cn("text-sm font-semibold text-danger", className)}>You save {local ?? formatMoney(discount.savingsPesewas)} ({discount.percent}%)</p>;
}

/** The one compact red discount badge, top-left on a product photo. */
export function DiscountBadge({ percent, className }: { percent: number; className?: string }) {
  return (
    <span className={cn("rounded-md bg-danger px-2 py-0.5 text-xs leading-5 font-bold text-white tabular-nums shadow-card", className)}>
      <span aria-hidden>-{percent}%</span><span className="sr-only">{percent}% off</span>
    </span>
  );
}
