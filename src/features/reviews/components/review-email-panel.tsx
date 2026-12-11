import { MailCheck, MailX } from "lucide-react";
import { SITE } from "@/config/site";
import type { EmailCheck, EmailStatus } from "@/server/config/email";
import { buildReviewRequestEmail } from "../request-email";

const LABEL: Record<EmailCheck, string> = { set: "Set", missing: "Not added yet", invalid: "Not valid" };

/**
 * Admin: whether review request emails are switched on, what is still missing (never a secret
 * value), the rules, and a preview of the email with sample data.
 */
export function ReviewEmailPanel({ status }: { status: EmailStatus }) {
  const sample = buildReviewRequestEmail({
    storeName: SITE.name, siteUrl: SITE.url, fullName: "Sample Customer", orderNumber: "SAMPLE-1001",
    items: [{ name: "Sample product", slug: "sample-product" }],
    unsubscribeUrl: `${SITE.url}/unsubscribe`, mailingAddress: status.mailingAddress ?? "[mailing address needed]", contactEmail: SITE.email,
  });
  const rows: [string, string][] = [
    ["Sends from", status.sender],
    ["Gmail app password (GMAIL_APP_PASSWORD)", LABEL[status.appPassword]],
    ["Daily job secret (CRON_SECRET)", LABEL[status.cronSecret]],
    ["Database server key (SUPABASE_SECRET_KEY)", LABEL[status.databaseKey]],
    ["Mailing address in emails (required by US law)", status.mailingAddress ?? "Not added yet"],
  ];
  return (
    <section aria-labelledby="review-emails" className="mb-6 rounded-xl border border-line bg-surface p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="review-emails" className="flex items-center gap-2 text-lg font-bold text-navy">
          {status.ready ? <MailCheck aria-hidden className="size-5 text-success" /> : <MailX aria-hidden className="size-5 text-muted" />}
          Review request emails
        </h2>
        <span className={status.ready ? "rounded-full bg-success-50 px-2.5 py-0.5 text-xs font-semibold text-success" : "rounded-full bg-canvas px-2.5 py-0.5 text-xs font-semibold text-muted"}>{status.ready ? "On" : "Off until set up"}</span>
      </div>
      <p className="mt-2 text-sm text-muted">
        Once a day, customers whose real order was delivered 5 or more days ago (up to 45 days) get one email asking them to review what they bought and haven&apos;t reviewed yet. Only signed-in customers with a confirmed email; never test-mode orders; never anyone who unsubscribed. No rewards or discounts are offered for reviews.
      </p>
      <dl className="mt-3 divide-y divide-line text-sm">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3 py-2"><dt className="text-muted">{k}</dt><dd className="text-right font-medium break-all">{v}</dd></div>)}
      </dl>
      <p className="mt-2 text-xs text-muted">Secrets are never typed in or shown here. Add them in Vercel (project espr-commerce-store, Settings, Environment Variables, Production, type Sensitive). This page updates after the next deployment.</p>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-semibold text-navy">Preview the email (sample data)</summary>
        <p className="mt-2 text-sm"><span className="text-muted">Subject:</span> <span className="font-semibold">{sample.subject}</span></p>
        <iframe title="Review request email preview" srcDoc={sample.html} sandbox="" className="mt-2 h-[34rem] w-full rounded-lg border border-line bg-canvas" />
      </details>
    </section>
  );
}
