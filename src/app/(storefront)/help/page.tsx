import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, CreditCard, PackageSearch, RefreshCw, Truck, User } from "lucide-react";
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
    { href: "/account/orders", Icon: User, title: "Your orders and account", text: "See past orders, addresses and profile details." },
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
    <div className="container-page py-6 md:py-8">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm text-muted"><Link href="/" className="hover:underline">Home</Link> / <span aria-current="page">Help</span></nav>
      <h1 className="mb-6 text-2xl font-bold md:text-3xl">How can we help?</h1>
      <ul className="grid gap-3 sm:grid-cols-2">
        {links.map(({ href, Icon, title, text }) => (
          <li key={href}>
            <Link href={href} className="flex h-full items-center gap-4 rounded-xl border border-line bg-surface p-4 shadow-card hover:border-navy/30 hover:shadow-raised">
              <Icon aria-hidden className="size-7 shrink-0 text-accent-600" strokeWidth={1.6} />
              <span className="min-w-0 flex-1"><span className="block font-semibold text-navy">{title}</span><span className="block text-sm text-muted">{text}</span></span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 mb-4 text-xl font-bold">Shopping with {SITE.shortName}</h2>
      <dl className="grid gap-3 md:grid-cols-3">
        {topics.map(({ Icon, title, text }) => (
          <div key={title} className="rounded-xl border border-line bg-canvas p-4">
            <dt className="flex items-center gap-2 font-semibold text-navy"><Icon aria-hidden className="size-5 text-accent-600" /> {title}</dt>
            <dd className="mt-1 text-sm text-ink">{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
