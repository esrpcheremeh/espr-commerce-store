import { BadgeCheck, MessageSquareText } from "lucide-react";
import { formatStoreDate } from "@/lib/time/format";
import { formatAverage, ratingDistribution, ratingSentence, reviewCountLabel } from "../rating";
import type { Review } from "../schema";
import { ReviewForm } from "./review-form";
import { Stars } from "./stars";

/**
 * Reviews tab on the product page: the average and star breakdown, every published review (newest
 * first) and the form to write or edit your own. Only real customer reviews are ever shown.
 */
export function ProductReviews({ reviews, productId, slug, productName }: { reviews: Review[]; productId: string; slug: string; productName: string }) {
  const count = reviews.length;
  const average = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
  return (
    <div className="grid gap-6 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-10">
      <div>
        {count ? (
          <>
            <p className="flex items-center gap-2">
              <span className="text-4xl font-extrabold text-navy">{formatAverage(average)}</span>
              <span>
                <Stars average={average} className="text-lg" />
                <span className="block text-sm text-muted">{reviewCountLabel(count)}</span>
              </span>
              <span className="sr-only">{ratingSentence({ average, count })}</span>
            </p>
            <ul className="mt-4 space-y-1.5" aria-label="Reviews by star rating">
              {ratingDistribution(reviews.map((r) => r.rating)).map(({ stars, count: n }) => (
                <li key={stars} className="flex items-center gap-2 text-sm">
                  <span className="w-12 shrink-0 text-muted">{stars} star</span>
                  <span aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-canvas ring-1 ring-line ring-inset">
                    <span className="block h-full rounded-full bg-star" style={{ width: `${(n / count) * 100}%` }} />
                  </span>
                  <span className="w-8 shrink-0 text-right text-muted">{n}<span className="sr-only"> {n === 1 ? "review" : "reviews"}</span></span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="flex items-start gap-3">
            <MessageSquareText aria-hidden className="mt-0.5 size-6 shrink-0 text-navy/50" />
            <div className="text-sm">
              <p className="font-semibold text-navy">No reviews yet</p>
              <p className="mt-1 text-muted">Be the first to review this product.</p>
            </div>
          </div>
        )}
      </div>

      <div className="min-w-0 space-y-5">
        <ReviewForm productId={productId} slug={slug} productName={productName} />
        {count ? (
          <ul className="divide-y divide-line border-t border-line" aria-label="Customer reviews">
            {reviews.map((r) => (
              <li key={r.id} className="py-4">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Stars average={r.rating} />
                  <span className="sr-only">{r.rating} out of 5 stars.</span>
                  <span className="font-bold text-navy">{r.title}</span>
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                  <span className="font-semibold text-ink">{r.authorName}</span>
                  <span aria-hidden>·</span>
                  <time dateTime={r.createdAt}>{formatStoreDate(r.createdAt)}</time>
                  {r.verifiedPurchase ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-success"><BadgeCheck aria-hidden className="size-3.5" />Verified purchase</span>
                  ) : null}
                  {r.isExample ? <span className="rounded-sm bg-canvas px-1.5 py-0.5 font-semibold text-muted">Example review</span> : null}
                </p>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-ink">{r.body}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
