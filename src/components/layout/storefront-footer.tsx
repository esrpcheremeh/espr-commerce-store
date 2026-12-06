import Image from "next/image";
import Link from "next/link";
import { ChevronRight, FileText, Headset, PackageSearch, RefreshCw, ShieldCheck, Truck, UserRound } from "lucide-react";
import { SITE } from "@/config/site";
import { CopyrightYear } from "./copyright-year";

const SHORTCUTS = [
  { href: "/track", label: "Track Order", Icon: PackageSearch },
  { href: "/help", label: "Get Help", Icon: Headset },
  { href: "/account", label: "My Account", Icon: UserRound },
];
const LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/products", label: "Shop" },
  { href: "/categories", label: "Categories" },
  { href: "/contact", label: "Contact" },
];
const POLICIES = [
  { href: "/privacy", label: "Privacy Policy", Icon: ShieldCheck },
  { href: "/terms", label: "Terms & Conditions", Icon: FileText },
  { href: "/shipping", label: "Shipping & Delivery", Icon: Truck },
  { href: "/returns", label: "Returns & Refunds", Icon: RefreshCw },
];

const CREDIT_MESSAGE =
  "Hello Nicholas, I came across ESPR Commerce Store and was impressed by the platform you designed and developed. I would kindly like to engage your services for a project or related task. Could we discuss this further?";
const CREDIT_URL = `https://wa.me/254727939626?text=${encodeURIComponent(CREDIT_MESSAGE)}`;

/** Approved footer design (owner, 2026-12-06): white logo, shortcuts, links, policies, credit. */
export function StorefrontFooter() {
  return (
    <footer className="relative mt-12 overflow-hidden bg-navy text-white">
      {/* Decorative blue and orange sweep from the approved design. */}
      <svg aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full md:h-24" viewBox="0 0 1440 120" preserveAspectRatio="none">
        <path d="M0 120V95C300 60 700 70 1000 85C1200 95 1340 80 1440 40V120Z" fill="#0b3a6b" opacity="0.55" />
        <path d="M760 120C1050 112 1290 90 1440 30V120Z" fill="var(--color-orange)" />
      </svg>

      <div className="container-page relative py-10 md:py-14">
        <Link href="/" aria-label={`${SITE.name} home`} className="mx-auto block w-fit">
          {/* The approved logo file, shown in monochrome white (colour filter only; shape unchanged). */}
          <Image src="/brand/espr-logo.svg" alt="" width={208} height={66} unoptimized className="h-14 w-auto brightness-0 invert md:h-20" />
        </Link>

        <ul className="mx-auto mt-8 grid max-w-4xl grid-cols-3 gap-2.5 sm:gap-4">
          {SHORTCUTS.map(({ href, label, Icon }) => (
            <li key={href}>
              <Link href={href} className="flex h-full flex-col items-center justify-center gap-1.5 rounded-xl border border-white/25 px-2 py-3 text-center text-sm font-semibold hover:border-orange hover:bg-white/5 sm:flex-row sm:gap-3 sm:px-4 sm:py-3.5 sm:text-base">
                <Icon aria-hidden className="size-7 shrink-0 text-orange sm:size-8" strokeWidth={1.7} />
                <span className="min-w-0 sm:flex-1 sm:text-left">{label}</span>
                <ChevronRight aria-hidden className="hidden size-5 shrink-0 sm:block" />
              </Link>
            </li>
          ))}
        </ul>

        <nav aria-label="Store" className="mt-7">
          <ul className="flex flex-wrap items-center justify-center gap-y-2 text-[0.8125rem] font-semibold min-[360px]:text-sm sm:text-base">
            {LINKS.map(({ href, label }) => (
              <li key={href} className="border-l-2 border-orange px-2 leading-none first:border-l-0 min-[360px]:px-3 sm:px-6">
                <Link href={href} className="hover:text-orange hover:underline">{label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Policies" className="mt-7 border-y border-white/20 py-5">
          <ul className="grid grid-cols-2 gap-x-3 gap-y-4 text-sm lg:flex lg:justify-between lg:gap-0">
            {POLICIES.map(({ href, label, Icon }) => (
              <li key={href} className="lg:flex-1 lg:border-l lg:border-white/20 lg:first:border-l-0">
                <Link href={href} className="flex items-center gap-2.5 hover:text-orange hover:underline lg:justify-center">
                  <Icon aria-hidden className="size-6 shrink-0 text-orange" strokeWidth={1.7} />
                  <span>{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-6 space-y-2 pb-8 text-center text-sm text-white/85 md:pb-12">
          <p>© <CopyrightYear fallback={new Date().getUTCFullYear()} /> {SITE.name}. All rights reserved.</p>
          <p>
            Designed &amp; Engineered by{" "}
            <a href={CREDIT_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-orange underline underline-offset-4 hover:text-orange">
              Nicholas Kioko<span className="sr-only"> (opens WhatsApp)</span>
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
