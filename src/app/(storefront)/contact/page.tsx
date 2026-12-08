import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, PackageSearch, RefreshCw, Truck } from "lucide-react";
import { ContactOptions } from "@/components/shared/contact-options";
import { StoreMap } from "@/components/shared/store-map";
import { SITE } from "@/config/site";

export const metadata: Metadata = { title: "Contact us", description: `Chat, call or email ${SITE.name}.${SITE.address ? ` Find us at ${SITE.address}.` : ""}` };

const QUICK = [
  { href: "/track", Icon: PackageSearch, title: "Where is my order?", text: "See every step of your order." },
  { href: "/shipping", Icon: Truck, title: "Delivery", text: "Fees, times and areas." },
  { href: "/returns", Icon: RefreshCw, title: "Returns and refunds", text: "Send something back." },
];

export default function ContactPage() {
  return (
    <div className="container-page py-8 md:py-12">
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="text-2xl font-bold md:text-4xl">We&apos;re here to help</h1>
        <p className="mt-2 text-muted md:text-lg">Have a question about a product, your order or delivery? Talk to a real person. We are happy to help.</p>
      </header>

      <ContactOptions className="mx-auto mt-8 max-w-4xl" />

      <section aria-labelledby="quick-h" className="mx-auto mt-10 max-w-4xl">
        <h2 id="quick-h" className="mb-3 text-lg font-bold">Quick answers</h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {QUICK.map(({ href, Icon, title, text }) => (
            <li key={href}>
              <Link href={href} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 hover:border-navy/40">
                <Icon aria-hidden className="size-6 shrink-0 text-accent" />
                <span className="min-w-0 flex-1"><span className="block font-semibold text-navy">{title}</span><span className="block text-sm text-muted">{text}</span></span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {SITE.address ? (
        <section aria-labelledby="visit-h" className="mx-auto mt-10 max-w-4xl">
          <h2 id="visit-h" className="mb-3 text-lg font-bold">Where to find us</h2>
          <StoreMap />
        </section>
      ) : null}
    </div>
  );
}
