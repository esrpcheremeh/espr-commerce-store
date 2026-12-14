import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, CreditCard, PackageSearch, RefreshCw, Truck, UserRound } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { GHANA_REGIONS } from "@/config/locale";
import { SITE } from "@/config/site";
import { MARKET } from "@/config/market";
import { US_SHIPPING, US_TV_SHIPPING_ZONES } from "@/config/us-policies";
import { formatMoney } from "@/lib/money/format";

export const metadata: Metadata = { title: "Help" };

/** Help centre. Only states facts that are true today; policies still to be approved say so. */
export default function HelpPage() {
  const links = [
    { href: "/track", Icon: PackageSearch, title: "Track an order", text: "Check the status of an order with your order number." },
    { href: "/account/orders", Icon: UserRound, title: "Your orders and account", text: "See past orders, addresses and profile details." },
  ];
  const topics = MARKET.id === "us" ? [
    { Icon: Truck, title: "Shipping", text: `Audio, accessories and charging ship free over ${formatMoney(US_SHIPPING.freeOverCents)}. TV shipping is priced per TV by delivery zone, from ${formatMoney(US_TV_SHIPPING_ZONES[0].parcelCents)}. TVs go to the 48 contiguous states; other items to all 50 states and D.C.` },
    { Icon: CreditCard, title: "Payments", text: "Pay securely by credit or debit card. New York orders include New York sales tax." },
    { Icon: RefreshCw, title: "Returns", text: "Changed your mind? Most items can be returned within 30 days of delivery." },
  ] : [
    { Icon: Truck, title: "Delivery", text: `We deliver to all ${GHANA_REGIONS.length} regions of Ghana. Your delivery fee and arrival date are shown before you pay.` },
    { Icon: CreditCard, title: "Payments", text: "Pay with Mobile Money (MTN, Telecel, AirtelTigo), card, or cash on delivery." },
    { Icon: RefreshCw, title: "Returns", text: "Changed your mind? Most items can be returned within 7 days of delivery." },
  ];
  return (
    <div className="container-page py-5 md:py-8">
      <div className="mx-auto max-w-6xl">
        <PageHeader title="How can we help?" current="Help" />

        <ul className="mx-auto grid max-w-4xl gap-3 sm:grid-cols-2">
          {links.map(({ href, Icon, title, text }) => (
            <li key={href}>
              <Link href={href} className="flex h-full items-center gap-4 rounded-lg border border-line bg-surface p-4 hover:border-navy/40">
                <Icon aria-hidden className="size-7 shrink-0 text-accent-600" strokeWidth={1.6} />
                <span className="min-w-0 flex-1"><span className="block font-semibold text-navy">{title}</span><span className="block text-sm text-muted">{text}</span></span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>

        <section aria-labelledby="shopping-h" className="mt-8 border-t border-line pt-6 md:mt-10 md:pt-8">
          <h2 id="shopping-h" className="text-center text-xl font-bold text-navy md:text-2xl">Shopping with {SITE.shortName}</h2>
          <dl className="mt-5 grid gap-4 md:grid-cols-3">
            {topics.map(({ Icon, title, text }) => (
              <div key={title} className="rounded-lg border border-line bg-surface p-5">
                <dt className="flex items-center gap-2 font-semibold text-navy"><Icon aria-hidden className="size-5 text-accent-600" /> {title}</dt>
                <dd className="mt-1 text-sm text-ink">{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
