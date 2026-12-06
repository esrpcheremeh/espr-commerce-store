import { Package } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * 1:1 product image with reserved space. Until approved product photography exists, a neutral
 * placeholder is shown instead of stock or generated imagery (DESIGN_SYSTEM.md: approved imagery only).
 */
export function ProductImage({ src, alt, className, priority }: { src: string | null; alt: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("relative aspect-square w-full overflow-hidden rounded-md bg-canvas", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote host allow-list not configured until storage is approved
        <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} className="size-full object-cover" />
      ) : (
        <div className="flex size-full flex-col items-center justify-center gap-2 text-muted" role="img" aria-label={`${alt}: photo coming soon`}>
          <Package aria-hidden className="size-10 text-navy/30" strokeWidth={1.5} />
          <span className="text-xs">Photo coming soon</span>
        </div>
      )}
    </div>
  );
}
