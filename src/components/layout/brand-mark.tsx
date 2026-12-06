import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/config/site";
import { cn } from "@/lib/cn";
import logo from "../../../public/brand/espr-logo-interim.png";

/**
 * ESPR logo. Interim raster cut from the owner's approved design mockup (docs/design/brand-assets.md);
 * replace with the approved SVG in public/brand/ when supplied. This component is the single place to swap it.
 * `onDark` puts the logo on a white chip so the navy wordmark stays readable on navy backgrounds.
 */
export function BrandMark({ className, href = "/", priority, onDark }: { className?: string; href?: string; priority?: boolean; onDark?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex shrink-0 items-center", onDark && "rounded-md bg-white px-2 py-1", className)} aria-label={`${SITE.name} home`}>
      <Image src={logo} alt={SITE.name} priority={priority} className="h-10 w-auto lg:h-14" sizes="(min-width: 1024px) 180px, 130px" />
    </Link>
  );
}
