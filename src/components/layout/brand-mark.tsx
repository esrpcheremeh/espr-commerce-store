import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/config/site";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/cn";

/**
 * The active brand's approved logo (src/config/brand.ts), used as supplied: never redrawn,
 * recoloured or stretched. `onDark` sets it on a white chip for navy backgrounds.
 */
export function BrandMark({ className, href = "/", priority, onDark }: { className?: string; href?: string; priority?: boolean; onDark?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex shrink-0 items-center", onDark && "rounded-md bg-surface px-2.5 py-1.5", className)} aria-label={`${SITE.name} home`}>
      <Image src={BRAND.logo.src} alt={SITE.name} width={BRAND.logo.width} height={BRAND.logo.height} priority={priority} unoptimized className="h-10 w-auto lg:h-14 2xl:h-[4.25rem]" />
    </Link>
  );
}
