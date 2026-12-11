import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, PackageSearch, RefreshCw, Truck } from "lucide-react";
import { ContactOptions } from "@/components/shared/contact-options";
import { PageHeader } from "@/components/shared/page-header";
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
    <div className="container-page py-5 md:py-8">
      <div className="mx-auto max-w-6xl">
        <PageHeader current="Contact Us" title="We're here to help" summary="Have a question about a product, your order or delivery? Talk to a real person. We are happy to help." />

        <ContactOptions className="mx-auto max-w-4xl" />

        <section aria-labelledby="quick-h" className="mx-auto mt-8 max-w-4xl border-t border-line pt-6 md:mt-10 md:pt-8">
          <h2 id="quick-h" className="mb-3 text-lg font-bold text-navy md:text-xl">Quick answers</h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {QUICK.map(({ href, Icon, title, text }) => (
              <li key={href}>
                <Link href={href} className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 hover:border-navy/40">
                  <Icon aria-hidden className="size-6 shrink-0 text-accent" />
                  <span className="min-w-0 flex-1"><span className="block font-semibold text-navy">{title}</span><span className="block text-sm text-muted">{text}</span></span>
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {SITE.address ? (
          <section aria-labelledby="visit-h" className="mx-auto mt-8 max-w-4xl border-t border-line pt-6 md:mt-10 md:pt-8">
            <h2 id="visit-h" className="mb-3 text-lg font-bold text-navy md:text-xl">Where to find us</h2>
            <StoreMap />
          </section>
        ) : null}
      </div>
    </div>
  );
}
