import { cn } from "@/lib/cn";
import { categoryTone } from "@/features/marketing/home-art";
import { CategoryIcon } from "./category-icon";
import { isIllustration } from "../query";

/**
 * Product photo on its category tone (DESIGN_SYSTEM.md "Product card"), fully visible and centred.
 * Products are published only with an approved photo; the icon fallback never shows a "coming soon" text.
 */
export function ProductImage({ src, alt, className, priority, categorySlug, ratio = "aspect-[4/3]" }: { src: string | null; alt: string; className?: string; priority?: boolean; categorySlug?: string | null; ratio?: string }) {
  return (
    <div className={cn("relative w-full overflow-hidden rounded-md", ratio, categoryTone(categorySlug ?? "", 0), className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage URLs; remote image optimisation not configured
        <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} className={cn("size-full", isIllustration(src) ? (ratio === "aspect-[4/3]" ? "object-cover" : "object-contain") : "object-contain p-[6%] drop-shadow-[0_10px_12px_rgb(8_45_85/0.28)]")} />
      ) : (
        <div className="flex size-full items-center justify-center" role="img" aria-label={alt}>
          <CategoryIcon slug={categorySlug ?? ""} className="size-1/4 text-white drop-shadow-sm" />
        </div>
      )}
    </div>
  );
}
