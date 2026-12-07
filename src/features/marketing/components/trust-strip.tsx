import { RefreshCw, ShieldCheck, Smartphone, Truck } from "lucide-react";
import { cn } from "@/lib/cn";
import { MARKET } from "@/config/market";

/**
 * Store promises from the approved home-page design. Delivery area and the returns window are
 * business policies from the market config; a promise the owner has not confirmed (null) shows
 * its title only. See docs/market-transition.md.
 */
const PROMISES = [
  { Icon: Truck, title: "Fast Delivery", text: MARKET.promises.delivery },
  { Icon: Smartphone, title: "Secure Payments", text: MARKET.promises.payments },
  { Icon: ShieldCheck, title: "Trusted Store", text: "Shop with confidence" },
  { Icon: RefreshCw, title: "Easy Returns", text: MARKET.promises.returns },
];

export function TrustStrip({ className }: { className?: string }) {
  return (
    <ul className={cn("grid grid-cols-4 gap-px overflow-hidden rounded-xl border border-line bg-line", className)}>
      {PROMISES.map(({ Icon, title, text }) => (
        <li key={title} className="flex min-w-0 flex-col items-center gap-1 bg-surface px-1 py-2.5 text-center md:flex-row md:gap-3 md:px-4 md:py-3 md:text-left">
          <Icon aria-hidden className="size-6 shrink-0 text-accent-600 md:size-8" strokeWidth={1.6} />
          <span className="min-w-0">
            <span className="block text-[0.6875rem] leading-tight font-semibold text-navy sm:text-xs md:text-sm">{title}</span>
            {text ? <span className="hidden text-xs text-muted sm:block">{text}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
