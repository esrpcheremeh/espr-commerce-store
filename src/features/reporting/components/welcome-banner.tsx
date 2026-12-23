import { BRAND } from "@/config/brand";
import type { RangeDays } from "../periods";
import { DateRangeMenu } from "./date-range-menu";

/**
 * Dashboard welcome banner (owner mockup 2026-12-23): personal greeting in the store's time zone, one
 * line of context and the date filter, with a light brand illustration (a shipping box carrying the
 * official logo file, unaltered, and a cart) on a blue-grey panel edged by the logo's blue and red sweep.
 */
export function WelcomeBanner({ greeting, name, range, children }: { greeting: string; name: string | null; range: RangeDays; children?: React.ReactNode }) {
  return (
    <section aria-labelledby="welcome" className="relative overflow-hidden rounded-xl border border-line-soft bg-surface shadow-card">
      <BannerArt className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-auto md:block" />
      <div className="relative flex min-h-[5.5rem] flex-wrap items-center justify-between gap-x-4 gap-y-2 p-3.5 md:justify-start md:gap-x-8 md:pr-48 lg:min-h-24 lg:p-4 lg:pr-52">
        <div className="min-w-0">
          <h1 id="welcome" className="text-xl leading-tight font-bold text-navy lg:text-2xl">
            {greeting}{name ? `, ${name}` : ""} <span aria-hidden>👋</span>
          </h1>
          {children ? <div className="mt-1.5">{children}</div> : <p className="mt-0.5 text-sm text-muted">Here&apos;s your store performance at a glance.</p>}
        </div>
        <DateRangeMenu value={range} />
      </div>
    </section>
  );
}

function BannerArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 180" className={className} aria-hidden preserveAspectRatio="xMaxYMid slice">
      {/* Blue-grey panel with the logo's blue and red sweep along its edge */}
      <path d="M120 0 C 92 60, 96 130, 150 180 L420 180 L420 0 Z" fill="var(--color-navy-50)" />
      <path d="M112 0 C 84 62, 90 132, 146 180" fill="none" stroke="var(--color-royal)" strokeWidth="7" strokeLinecap="round" />
      <path d="M100 0 C 74 60, 80 128, 132 180" fill="none" stroke="var(--color-brand-red)" strokeWidth="3" strokeLinecap="round" />
      {/* Shelf line */}
      <path d="M150 162 H410" stroke="var(--color-art-shelf)" strokeWidth="2" />
      {/* Shipping box: top, front and side faces */}
      <path d="M178 72 L290 72 L314 56 L202 56 Z" fill="var(--color-art-box-top)" />
      <path d="M232 56 L246 56 L270 72 L256 72 Z" fill="var(--color-art-tape)" opacity="0.8" />
      <rect x="178" y="72" width="112" height="88" fill="var(--color-art-box)" />
      <path d="M290 72 L314 56 L314 144 L290 160 Z" fill="var(--color-art-box-side)" />
      <rect x="190" y="98" width="88" height="40" rx="5" fill="var(--color-surface)" />
      <image href={BRAND.logo.src} x="194" y="101" width="80" height="34" preserveAspectRatio="xMidYMid meet" />
      {/* Cart with parcels */}
      <rect x="338" y="96" width="22" height="18" rx="2" fill="var(--color-art-box-top)" />
      <rect x="362" y="90" width="18" height="24" rx="2" fill="var(--color-royal)" opacity="0.85" />
      <path d="M322 92 H334 L346 140 H392 L402 106 H340" fill="none" stroke="var(--color-accent)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M344 122 H396" stroke="var(--color-accent)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="352" cy="152" r="6" fill="var(--color-navy)" />
      <circle cx="386" cy="152" r="6" fill="var(--color-navy)" />
    </svg>
  );
}
