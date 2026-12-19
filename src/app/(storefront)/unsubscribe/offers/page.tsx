import type { Metadata } from "next";
import Link from "next/link";
import { IconMail, IconSuccess } from "@/components/ui/icons";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { SITE } from "@/config/site";
import { unsubscribeFromOffers } from "@/features/marketing/actions";
import { verifyOffersUnsubscribeToken } from "@/features/marketing/offers-unsubscribe-token";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

type Props = { searchParams: Promise<{ t?: string; done?: string; error?: string }> };

/** Unsubscribe from offer emails. Opening the link changes nothing; one button confirms, no sign-in needed. */
export default async function OffersUnsubscribePage({ searchParams }: Props) {
  const { t, done, error } = await searchParams;
  const valid = !!verifyOffersUnsubscribeToken(t, process.env.CRON_SECRET);
  return (
    <div className="container-page py-5 md:py-8">
      <div className="mx-auto max-w-2xl">
        <PageHeader current="Unsubscribe" title="Offer emails" />
        <div className="rounded-xl border border-line bg-surface p-5 text-center shadow-card md:p-8">
          {done ? (
            <>
              <IconSuccess aria-hidden className="mx-auto size-10 text-success" />
              <h2 className="mt-3 text-lg font-bold text-navy">You&apos;re unsubscribed</h2>
              <p className="mt-2 text-muted">We won&apos;t send you offers or reminders by email again. Order and delivery updates are not affected.</p>
              <Button asChild variant="outline" className="mt-5"><Link href="/">Continue shopping</Link></Button>
            </>
          ) : valid && t ? (
            <>
              <IconMail aria-hidden className="mx-auto size-10 text-navy" />
              <h2 className="mt-3 text-lg font-bold text-navy">Stop offer emails?</h2>
              <p className="mt-2 text-muted">You signed up for offers from {SITE.name}. You can turn these off.</p>
              {error ? <Notice tone="warning" role="alert" title="That didn't work" className="mt-4 text-left">Please try again in a moment.</Notice> : null}
              <form action={unsubscribeFromOffers.bind(null, t)} className="mt-5">
                <Button type="submit" size="lg">Unsubscribe</Button>
              </form>
            </>
          ) : (
            <>
              <IconMail aria-hidden className="mx-auto size-10 text-muted" />
              <h2 className="mt-3 text-lg font-bold text-navy">This link isn&apos;t valid</h2>
              <p className="mt-2 text-muted">Use the unsubscribe link at the bottom of the email, or write to <a href={`mailto:${SITE.email}`} className="font-semibold text-navy underline">{SITE.email}</a> and we&apos;ll do it for you.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
