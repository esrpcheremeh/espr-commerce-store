import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/config/site";
import { cn } from "@/lib/cn";

/**
 * Approved ESPR logo (public/brand/espr-logo.svg, supplied by the owner 2026-12-06). Used as-is:
 * never redrawn, recoloured or stretched. `onDark` sets it on a white chip for navy backgrounds,
 * because the wordmark is navy.
 */
export function BrandMark({ className, href = "/", priority, onDark }: { className?: string; href?: string; priority?: boolean; onDark?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex shrink-0 items-center", onDark && "rounded-md bg-white px-2.5 py-1.5", className)} aria-label={`${SITE.name} home`}>
      <Image src="/brand/espr-logo.svg" alt={SITE.name} width={208} height={66} priority={priority} unoptimized className="h-10 w-auto lg:h-14" />
    </Link>
  );
}
