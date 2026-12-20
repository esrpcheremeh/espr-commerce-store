import Image from "next/image";
import Link from "next/link";
import { PackageSearch, ShieldCheck, Truck } from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { SITE } from "@/config/site";
import { BRAND } from "@/config/brand";
import { MARKET } from "@/config/market";

const POINTS = [
  { Icon: Truck, text: MARKET.id === "us" ? "Shipping to all 50 states" : "Delivery to all 16 regions of Ghana" },
  { Icon: PackageSearch, text: "Follow every order, step by step" },
  { Icon: ShieldCheck, text: MARKET.id === "us" ? "Secure card checkout" : "Pay safely with Mobile Money, card or on delivery" },
];

/** Layout for sign-in, sign-up and password pages: brand panel on large screens, form card. */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main id="main" className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden overflow-hidden bg-navy p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <Link href="/" aria-label={`${SITE.name} home`} className="w-fit rounded-lg bg-surface px-3 py-2">
          <Image src={BRAND.logo.src} alt="" width={BRAND.logo.width} height={BRAND.logo.height} unoptimized className="h-14 w-auto" />
        </Link>
        <div className="max-w-md">
          <p className="text-3xl leading-tight font-bold xl:text-4xl">Everyday shopping, delivered to your door.</p>
          <ul className="mt-8 space-y-4">
            {POINTS.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-base text-white/90">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10"><Icon aria-hidden className="size-5 text-accent" /></span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        {SITE.tagline ? <p className="text-sm text-white/60">{SITE.tagline}</p> : <span />}
        <svg aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full" viewBox="0 0 600 100" preserveAspectRatio="none">
          <path d="M300 100C420 92 530 70 600 20V100Z" fill="var(--color-accent)" opacity="0.9" />
        </svg>
      </aside>

      <div className="flex flex-col">
        <div className="container-page flex h-16 items-center lg:hidden"><BrandMark priority /></div>
        <div className="flex flex-1 items-start justify-center px-4 py-6 sm:items-center sm:py-10">
          <div className="w-full max-w-md">
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-8">
              <h1 className="text-2xl font-bold">{title}</h1>
              {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
              <div className="mt-6">{children}</div>
            </div>
            {footer ? <div className="mt-5 text-center text-sm text-muted">{footer}</div> : null}
          </div>
        </div>
      </div>
    </main>
  );
}
