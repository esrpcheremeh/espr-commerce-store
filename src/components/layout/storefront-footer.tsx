import Link from "next/link";
import { BrandMark } from "./brand-mark";
import { SITE } from "@/config/site";
import { GHANA_REGIONS } from "@/config/locale";

export function StorefrontFooter() {
  const year = new Date().getUTCFullYear();
  const col = "space-y-2 text-sm";
  const link = "text-white/80 hover:text-white hover:underline";
  return (
    <footer className="mt-12 bg-navy text-white">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <BrandMark onDark />
          <p className="max-w-xs text-sm text-white/75">{SITE.description}</p>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold text-white">Shop</h2>
          <ul className={col}>
            <li><Link className={link} href="/products">All products</Link></li>
            <li><Link className={link} href="/deals">Deals</Link></li>
            <li><Link className={link} href="/categories">All categories</Link></li>
            <li><Link className={link} href="/cart">Cart</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold text-white">Your account</h2>
          <ul className={col}>
            <li><Link className={link} href="/login">Sign in or create account</Link></li>
            <li><Link className={link} href="/account/orders">My orders</Link></li>
            <li><Link className={link} href="/track">Track an order</Link></li>
            <li><Link className={link} href="/help">Help</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold text-white">Delivery across Ghana</h2>
          <p className="text-sm text-white/75">
            We plan to deliver to all {GHANA_REGIONS.length} regions, from Greater Accra and Ashanti to the Upper West. Delivery fees and times will be shown at checkout.
          </p>
          <p className="mt-3 text-sm text-white/75">Payments: Mobile Money and cards (coming soon).</p>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-white/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {SITE.name}. Prices in Ghana cedis (GHS).</p>
          <p>{SITE.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
