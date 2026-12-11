import Link from "next/link";
import { Star } from "lucide-react";
import { formatAverage, ratingSentence, reviewCountLabel, type RatingSummary } from "../rating";
import { Stars } from "./stars";

/**
 * Rating line on a product card: stars, average and review count from real customer reviews, linking
 * to the product's reviews. Before the first review it says so; a rating is never invented.
 */
export function CardRating({ rating, href }: { rating?: RatingSummary; href: string }) {
  // Same-page "#reviews" uses a plain link so the product tabs see the hash change and open Reviews.
  const Anchor = href.startsWith("#") ? "a" : Link;
  if (!rating?.count) {
    return (
      <Anchor href={href} className="inline-flex min-h-5 items-center gap-1 self-start text-xs text-muted hover:text-navy hover:underline md:text-sm">
        <Star aria-hidden className="size-3.5 text-line" strokeWidth={2} /> No reviews yet
      </Anchor>
    );
  }
  return (
    <Anchor href={href} aria-label={ratingSentence(rating)} className="inline-flex min-h-5 items-center gap-1.5 self-start text-xs text-muted hover:underline md:text-sm">
      <Stars average={rating.average} className="text-[0.8125rem] md:text-[0.9375rem]" />
      {/* Phones: "4.5 (12)" so the line never wraps; wider screens: "4.5 (12 reviews)". */}
      <span className="whitespace-nowrap"><span className="font-semibold text-ink">{formatAverage(rating.average)}</span> (<span className="md:hidden">{rating.count.toLocaleString("en-US")}</span><span className="max-md:hidden">{reviewCountLabel(rating.count)}</span>)</span>
    </Anchor>
  );
}
