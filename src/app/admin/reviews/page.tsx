import Link from "next/link";
import { BadgeCheck, Star } from "lucide-react";
import { AdminPageHeader } from "@/components/shared/admin-page";
import { EmptyState } from "@/components/shared/empty-state";
import { formatAccraDate } from "@/lib/time/format";
import { listAdminReviews } from "@/features/reviews/server/admin-reviews";
import { ReviewVisibility } from "@/features/reviews/components/review-visibility";
import { Stars } from "@/features/reviews/components/stars";
import { getAdminContext } from "@/server/auth/viewer";
import { emailStatus } from "@/server/config/email";
import { ReviewEmailPanel } from "@/features/reviews/components/review-email-panel";

export const metadata = { title: "Reviews" };

export default async function AdminReviewsPage() {
  const ctx = await getAdminContext();
  const reviews = await listAdminReviews(ctx);
  return (
    <>
      <AdminPageHeader
        title="Reviews"
        description="Customer reviews appear in the store as soon as they are posted. Hide any review that breaks the rules (spam, abuse, personal details); you cannot change what a customer wrote."
        sample={ctx.mode === "preview"}
      />
      <ReviewEmailPanel status={emailStatus()} />
      {reviews.length === 0 ? (
        <EmptyState icon={Star} title="No reviews yet">
          {ctx.mode === "preview" ? "Sign in with an admin account to see customer reviews." : "When customers review a product, their reviews appear here."}
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm text-muted">
                    {r.productSlug ? <Link href={`/products/${r.productSlug}`} className="font-semibold text-navy hover:underline">{r.productName}</Link> : r.productName}
                    {r.isHidden ? <span className="ml-2 rounded bg-danger-50 px-1.5 py-0.5 text-xs font-semibold text-danger">Hidden</span> : null}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2"><Stars average={r.rating} /><span className="sr-only">{r.rating} out of 5 stars.</span><span className="font-bold text-navy">{r.title}</span></p>
                  <p className="mt-1 text-xs text-muted">
                    {r.authorName} · {formatAccraDate(r.createdAt)}
                    {r.verifiedPurchase ? <span className="ml-2 inline-flex items-center gap-1 font-semibold text-success"><BadgeCheck aria-hidden className="size-3.5" />Verified purchase</span> : null}
                  </p>
                </div>
                <ReviewVisibility id={r.id} hidden={r.isHidden} />
              </div>
              <p className="mt-2 text-sm whitespace-pre-line text-ink">{r.body}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
