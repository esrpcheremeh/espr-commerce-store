import { formatMoney } from "@/lib/money/format";
import { cn } from "@/lib/cn";
import { discountOf } from "../pricing";

/**
 * Selling price in bold navy with the verified original price beside it, smaller, grey and struck
 * through (DESIGN_SYSTEM.md "Prices and discounts"). The original appears only for a genuine
 * discount (`discountOf`); otherwise the regular price stands alone. Used on cards, product pages
 * and Quick View so every price looks the same.
 */
export function PriceTag({ pesewas, compareAtPesewas, from, size = "card", className }: { pesewas: string; compareAtPesewas?: string | null; from?: boolean; size?: "card" | "detail"; className?: string }) {
  const discount = discountOf(pesewas, compareAtPesewas);
  const detail = size === "detail";
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      {from ? <span className={cn("font-medium text-muted", detail ? "text-sm" : "text-xs md:text-sm")}>from</span> : null}
      <span className={cn("font-extrabold text-navy tabular-nums", detail ? "text-2xl md:text-3xl" : "text-lg leading-7 md:text-xl")}>
        {discount ? <span className="sr-only">Now </span> : null}{formatMoney(pesewas)}
      </span>
      <WasPrice pesewas={pesewas} compareAtPesewas={compareAtPesewas} className={detail ? "text-base md:text-lg" : "text-xs md:text-sm"} />
    </p>
  );
}

/** Just the struck-through original price (cart lines); nothing without a genuine discount. */
export function WasPrice({ pesewas, compareAtPesewas, className }: { pesewas: string; compareAtPesewas?: string | null; className?: string }) {
  const discount = discountOf(pesewas, compareAtPesewas);
  if (!discount) return null;
  return <s className={cn("text-muted tabular-nums", className)}><span className="sr-only">Was </span>{formatMoney(discount.comparePesewas)}</s>;
}

/** "You save $20.00 (20%)" under a product-page price; nothing without a genuine discount. */
export function SavingsNote({ pesewas, compareAtPesewas, className }: { pesewas: string; compareAtPesewas?: string | null; className?: string }) {
  const discount = discountOf(pesewas, compareAtPesewas);
  if (!discount) return null;
  return <p className={cn("text-sm font-semibold text-danger", className)}>You save {formatMoney(discount.savingsPesewas)} ({discount.percent}%)</p>;
}

/** The one compact red discount badge, top-left on a product photo. */
export function DiscountBadge({ percent, className }: { percent: number; className?: string }) {
  return (
    <span className={cn("rounded-md bg-danger px-2 py-0.5 text-xs leading-5 font-bold text-white tabular-nums shadow-card", className)}>
      <span aria-hidden>-{percent}%</span><span className="sr-only">{percent}% off</span>
    </span>
  );
}
