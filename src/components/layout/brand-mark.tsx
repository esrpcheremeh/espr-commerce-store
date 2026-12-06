import Link from "next/link";
import { SITE } from "@/config/site";
import { cn } from "@/lib/cn";

/**
 * Temporary text wordmark. DESIGN_SYSTEM.md forbids redrawing the approved navy/orange bag logo;
 * the approved SVGs are not yet in the repository (docs/design/brand-assets.md). When they are
 * added under public/brand/, this component is the single place to swap them in.
 */
export function BrandMark({ className, tagline = false, href = "/" }: { className?: string; tagline?: boolean; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex flex-col leading-none text-navy", className)} aria-label={`${SITE.name} home`}>
      <span className="text-xl font-extrabold tracking-tight md:text-2xl">
        ESPR<span className="text-orange" aria-hidden>.</span>
      </span>
      {tagline ? <span className="mt-1 text-[0.625rem] font-semibold tracking-[0.18em] text-muted">{SITE.tagline}</span> : null}
    </Link>
  );
}
