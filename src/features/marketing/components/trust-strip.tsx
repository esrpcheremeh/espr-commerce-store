import { BadgeCheck, PackageOpen, ShieldCheck, Truck } from "lucide-react";
import { cn } from "@/lib/cn";
import { MARKET } from "@/config/market";

/**
 * Store promises from the approved home-page design. Delivery area, payments and the returns window
 * are business policies from the market config; a promise the owner has not confirmed (null) shows
 * its title only. Full width under the sidebar and banner (DESIGN_SYSTEM.md, Layout standards).
 */
const PROMISES = [
  { Icon: Truck, title: MARKET.id === "us" ? "Shipping" : "Fast Delivery", text: MARKET.promises.delivery },
  { Icon: ShieldCheck, title: "Secure Payments", text: MARKET.promises.payments },
  { Icon: BadgeCheck, title: "Trusted Store", text: MARKET.promises.trust },
  { Icon: PackageOpen, title: "Easy Returns", text: MARKET.promises.returns },
];

export function TrustStrip({ className }: { className?: string }) {
  return (
    <ul className={cn("grid grid-cols-4 rounded-xl border border-line bg-surface shadow-card", className)}>
      {PROMISES.map(({ Icon, title, text }, i) => (
        <li
          key={title}
          className={cn(
            "flex min-w-0 flex-col items-center gap-1 px-1 py-2.5 text-center md:flex-row md:justify-center md:gap-4 md:px-4 md:py-4 md:text-left",
            i > 0 && "relative before:absolute before:inset-y-3 before:left-0 before:w-px before:bg-line md:before:inset-y-4",
          )}
        >
          <Icon aria-hidden className="size-6 shrink-0 text-accent md:size-9 2xl:size-10" strokeWidth={1.5} />
          <span className="min-w-0">
            <span className="block text-[0.6875rem] leading-tight font-semibold text-navy sm:text-xs md:text-base md:font-bold 2xl:text-lg">{title}</span>
            {text ? <span className="hidden text-xs text-muted sm:block md:text-sm 2xl:text-base">{text}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
