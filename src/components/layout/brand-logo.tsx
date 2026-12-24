import Image from "next/image";
import Link from "next/link";
import { SITE } from "@/config/site";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/cn";

type Variant = "main" | "white";
type Size = "header" | "sidebar" | "footer" | "panel" | "receipt";

/** Heights per place the logo appears, kept in one spot so every surface stays consistent. */
const SIZES: Record<Size, string> = {
  header: "h-12 lg:h-16 2xl:h-[4.5rem]",
  sidebar: "h-11",
  footer: "h-16 lg:h-24",
  panel: "h-20",
  receipt: "h-14",
};

/**
 * The only way pages show the brand logo (ALL_SYSTEMS.md, brand assets). Files come from
 * src/config/brand.ts: `main` (full colour, for light surfaces) and `white` (monochrome, for navy
 * surfaces such as the footer, with no plate). Used as supplied: never redrawn, recoloured,
 * cropped or stretched. Pass `href` to make it a home link.
 */
export function BrandLogo({ variant = "main", size = "header", href, priority, className, decorative }: {
  variant?: Variant; size?: Size; href?: string; priority?: boolean; className?: string; decorative?: boolean;
}) {
  const img = (
    <Image
      src={variant === "white" ? BRAND.logo.white : BRAND.logo.src}
      alt={href || decorative ? "" : SITE.name}
      width={BRAND.logo.width}
      height={BRAND.logo.height}
      priority={priority}
      unoptimized
      className={cn("block w-auto max-w-full", SIZES[size], !href && className)}
    />
  );
  if (!href) return img;
  return <Link href={href} aria-label={`${SITE.name} home`} className={cn("inline-flex shrink-0 items-center", className)}>{img}</Link>;
}
