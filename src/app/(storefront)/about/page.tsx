import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, CreditCard, MapPinned, PackageSearch, ShoppingBag, Truck, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pending } from "@/components/shared/pending-approval";
import { SITE } from "@/config/site";
import { MARKET } from "@/config/market";

export const metadata: Metadata = { title: "About us", description: SITE.description };

const PROMISES = MARKET.id === "us"
  ? [
      { Icon: BadgeCheck, title: "Fair, clear prices", text: "Fair US prices. Shipping and any sales tax are shown before you pay." },
      { Icon: Wallet, title: "Secure checkout", text: "Pay safely by credit or debit card." },
      { Icon: Truck, title: "Shipping nationwide", text: "We ship to all 50 states and Washington, D.C." },
    ]
  : [
      { Icon: BadgeCheck, title: "Fair, clear prices", text: "The price you see is the price you pay. Delivery is shown before you pay." },
      { Icon: Wallet, title: "Pay your way", text: "Mobile Money, card, or cash when your order arrives." },
      { Icon: Truck, title: "Delivery across Ghana", text: "We deliver to all 16 regions, right to your door." },
    ];

const STEPS = [
  { Icon: ShoppingBag, title: "Choose", text: "Find what you need and add it to your cart." },
  { Icon: CreditCard, title: "Pay", text: MARKET.id === "us" ? "Tell us where to ship and pay securely." : "Tell us where to deliver and pay the way you like." },
  { Icon: PackageSearch, title: "Receive", text: "Follow your order until it reaches you." },
];

export default function AboutPage() {
  return (
    <div className="pb-4">
      <section className="bg-navy text-white">
        <div className="container-page py-10 text-center md:py-16">
          <h1 className="text-3xl font-bold text-white md:text-5xl">Shopping made simple</h1>
          <p className="mx-auto mt-3 max-w-2xl text-white/85 md:text-lg">{MARKET.id === "us" ? `${SITE.name} brings quality everyday products together in one place, and ships them to your door anywhere in the United States.` : `${SITE.name} brings quality everyday products together in one place, and delivers them to your door anywhere in Ghana.`}</p>
          <Button asChild size="lg" className="mt-6"><Link href="/products">Start shopping</Link></Button>
        </div>
      </section>

      <section aria-labelledby="promise-h" className="container-page py-10 md:py-14">
        <h2 id="promise-h" className="text-center text-xl font-bold md:text-3xl">Our promise to you</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {PROMISES.map(({ Icon, title, text }) => (
            <li key={title} className="rounded-xl border border-line bg-surface p-5 text-center shadow-card">
              <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent/10 text-accent"><Icon aria-hidden className="size-6" /></span>
              <h3 className="mt-3 font-bold text-navy">{title}</h3>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-h" className="bg-canvas">
        <div className="container-page py-10 md:py-14">
          <h2 id="how-h" className="text-center text-xl font-bold md:text-3xl">How it works</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ Icon, title, text }, i) => (
              <li key={title} className="flex items-start gap-4 rounded-xl bg-surface p-5 shadow-card">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white">{i + 1}</span>
                <div>
                  <h3 className="flex items-center gap-2 font-bold text-navy"><Icon aria-hidden className="size-5 text-accent" />{title}</h3>
                  <p className="mt-1 text-sm text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="story-h" className="container-page py-10 md:py-14">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="story-h" className="text-xl font-bold md:text-3xl">Our story</h2>
          {MARKET.id === "us" ? (
            <p className="mt-3 text-muted md:text-lg">{SITE.legalName} is an online store based in New York. We bring together the things American families shop for most, from auto accessories to women&apos;s and kids&apos; fashion, activewear and drinkware, and ship them to every state.</p>
          ) : (
            <p className="mt-3 text-muted md:text-lg"><Pending note="owner's story: founding, location, team">{SITE.shortName} was started in Accra to make online shopping simple, honest and reliable for everyone in Ghana.</Pending></p>
          )}
          <p className="mt-6 flex items-center justify-center gap-2 text-sm text-muted"><MapPinned aria-hidden className="size-4 text-accent" /> Based in {SITE.area}. <Link href="/contact" className="font-semibold text-navy underline">Contact us</Link></p>
        </div>
      </section>
    </div>
  );
}
