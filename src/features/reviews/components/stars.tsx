import { Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { starFills } from "../rating";

/**
 * Five stars for a rating, filled to the nearest half. Decorative: callers always show the number
 * next to it or give a text alternative, so the stars themselves are hidden from screen readers.
 */
export function Stars({ average, className }: { average: number; className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex shrink-0 items-center gap-px", className)}>
      {starFills(average).map((fill, i) => (
        <span key={i} className="relative inline-flex">
          <Star className="size-[1em] fill-line text-line" strokeWidth={1.5} />
          {fill !== "empty" ? (
            <span className={cn("absolute inset-y-0 left-0 overflow-hidden", fill === "half" ? "w-1/2" : "w-full")}>
              <Star className="size-[1em] fill-star text-star" strokeWidth={1.5} />
            </span>
          ) : null}
        </span>
      ))}
    </span>
  );
}
