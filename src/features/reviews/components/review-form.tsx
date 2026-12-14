"use client";
import { useEffect, useId, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, PenLine, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { cn } from "@/lib/cn";
import { useAccount } from "@/features/auth/use-account";
import { deleteMyReview, getMyReview, saveReview, type MyReview, type ReviewActionResult } from "../actions";
import { Stars } from "./stars";

const STAR_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/**
 * Write, edit or delete your own review. Visitors are asked to sign in; guest checkout sessions
 * count as signed out. The page itself stays pre-rendered: this part loads for the visitor only.
 */
export function ReviewForm({ productId, slug, productName }: { productId: string; slug: string; productName: string }) {
  const account = useAccount();
  const router = useRouter();
  const [mine, setMine] = useState<MyReview | null>(null);
  const [editing, setEditing] = useState(false);
  const [result, setResult] = useState<ReviewActionResult | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!account.signedIn) return;
    let live = true;
    getMyReview(productId).then((r) => { if (live) setMine(r); }, () => undefined);
    return () => { live = false; };
  }, [account.signedIn, productId]);

  if (!account.signedIn) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-canvas p-4">
        <p className="text-sm text-ink"><span className="font-semibold text-navy">Own this product?</span> Share your experience with other shoppers.</p>
        <Button asChild variant="outline"><Link href={`/login?next=${encodeURIComponent(`/products/${slug}`)}`}><PenLine aria-hidden />Sign in to write a review</Link></Button>
      </div>
    );
  }
  if (!mine) return <p className="text-sm text-muted" aria-busy>Loading your review…</p>;

  const own = mine.review;
  if (own && !editing) {
    return (
      <div className="rounded-lg border border-line p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-navy">Your review</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => { setResult(null); setEditing(true); }}>Edit</Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => {
              if (!window.confirm("Delete your review?")) return;
              start(async () => {
                const r = await deleteMyReview(productId, slug);
                setResult(r);
                if (r.ok) { setMine({ ...mine, review: null }); router.refresh(); }
              });
            }}>Delete</Button>
          </div>
        </div>
        <p className="mt-2 flex items-center gap-2 text-sm"><Stars average={own.rating} /><span className="font-semibold text-ink">{own.title}</span></p>
        <p className="mt-1 text-sm whitespace-pre-line text-ink">{own.body}</p>
        {own.isHidden ? <p className="mt-2 text-xs text-muted">This review has been hidden from the store by our team.</p> : null}
        {result ? <p role="status" className={cn("mt-2 text-sm", result.ok ? "text-success" : "text-danger")}>{result.message}</p> : null}
      </div>
    );
  }
  if (!own && !editing) {
    return (
      <div className="space-y-2">
        {result?.ok ? <Notice tone="success" role="status" title={result.message} /> : null}
        <Button variant="outline" onClick={() => { setResult(null); setEditing(true); }}><PenLine aria-hidden />Write a review</Button>
      </div>
    );
  }
  return (
    <ReviewFields
      key={own ? "edit" : "new"}
      productName={productName}
      initial={own ?? { rating: 0, title: "", body: "", authorName: mine.defaultName }}
      pending={pending}
      result={result}
      onCancel={() => { setEditing(false); setResult(null); }}
      onSubmit={(values) => start(async () => {
        const r = await saveReview({ productId, slug, ...values });
        setResult(r);
        if (r.ok) {
          setMine({ ...mine, review: { ...values, isHidden: own?.isHidden ?? false } });
          setEditing(false);
          router.refresh();
        }
      })}
    />
  );
}

type Values = { rating: number; title: string; body: string; authorName: string };

function ReviewFields({ productName, initial, pending, result, onCancel, onSubmit }: {
  productName: string; initial: Values; pending: boolean; result: ReviewActionResult | null; onCancel: () => void; onSubmit: (v: Values) => void;
}) {
  const id = useId();
  const [v, setV] = useState<Values>(initial);
  const [hover, setHover] = useState(0);
  const errors = result && !result.ok ? result.fieldErrors ?? {} : {};
  const shown = hover || v.rating;
  return (
    <form
      className="space-y-4 rounded-lg border border-line p-4 md:p-5"
      onSubmit={(e) => { e.preventDefault(); onSubmit(v); }}
      noValidate
    >
      <h3 className="font-bold text-navy">{initial.title ? "Edit your review" : `Review ${productName}`}</h3>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold text-ink">Your rating</legend>
        <div className="flex items-center gap-2" onMouseLeave={() => setHover(0)}>
          <div className="flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="cursor-pointer p-0.5" onMouseEnter={() => setHover(n)}>
                <input type="radio" name={`${id}-rating`} value={n} checked={v.rating === n} onChange={() => setV({ ...v, rating: n })} className="peer sr-only" aria-label={`${n} star${n === 1 ? "" : "s"}: ${STAR_WORDS[n]}`} />
                <Star aria-hidden className={cn("size-8 rounded peer-focus-visible:outline-2 peer-focus-visible:outline-accent", n <= shown ? "fill-star text-star" : "fill-line text-line")} strokeWidth={1.5} />
              </label>
            ))}
          </div>
          <span className="text-sm text-muted">{STAR_WORDS[shown]}</span>
        </div>
        {errors.rating ? <FieldError>{errors.rating}</FieldError> : null}
      </fieldset>
      <div>
        <Label htmlFor={`${id}-title`}>Title</Label>
        <Input id={`${id}-title`} value={v.title} maxLength={120} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="Sum it up in a few words" aria-invalid={!!errors.title} />
        {errors.title ? <FieldError>{errors.title}</FieldError> : null}
      </div>
      <div>
        <Label htmlFor={`${id}-body`}>Your review</Label>
        <Textarea id={`${id}-body`} value={v.body} maxLength={2000} rows={5} onChange={(e) => setV({ ...v, body: e.target.value })} placeholder="What did you like or dislike? How are you using it?" aria-invalid={!!errors.body} />
        {errors.body ? <FieldError>{errors.body}</FieldError> : null}
      </div>
      <div>
        <Label htmlFor={`${id}-name`}>Name shown with your review</Label>
        <Input id={`${id}-name`} value={v.authorName} maxLength={40} autoComplete="nickname" onChange={(e) => setV({ ...v, authorName: e.target.value })} aria-invalid={!!errors.authorName} />
        <FieldHint>Your email address is never shown.</FieldHint>
        {errors.authorName ? <FieldError>{errors.authorName}</FieldError> : null}
      </div>
      {result && !result.ok ? <p role="alert" className="text-sm text-danger">{result.message}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>{pending ? <LoaderCircle aria-hidden className="animate-spin" /> : null}{initial.title ? "Save changes" : "Post review"}</Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>Cancel</Button>
      </div>
    </form>
  );
}
