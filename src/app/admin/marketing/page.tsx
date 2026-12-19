import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { IconMail } from "@/components/ui/icons";
import { MARKET } from "@/config/market";
import { sendingBlockers } from "@/features/marketing/server/email-marketing";
import { OfferComposer, ReminderEmailButton } from "@/features/marketing/components/email-actions";
import { AdminPageHeader } from "@/components/shared/admin-page";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/cn";
import { formatAccraDate } from "@/lib/time/format";
import { formatPhone } from "@/lib/phone";
import { listReminderContacts, type ReminderFilter } from "@/features/marketing/server/admin-reminders";
import { reminderMessage, whatsappSendUrl } from "@/features/marketing/reminders";
import { ReminderActions } from "@/features/marketing/components/reminder-actions";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Marketing" };

type Channel = "email" | "whatsapp";

export default async function AdminMarketingPage({ searchParams }: { searchParams: Promise<{ show?: string; channel?: string }> }) {
  const sp = await searchParams;
  const filter: ReminderFilter = sp.show === "all" ? "all" : "unfinished";
  const channel: Channel = sp.channel === "whatsapp" || sp.channel === "email" ? sp.channel : MARKET.whatsAppSignUp ? "whatsapp" : "email";
  const ctx = await getAdminContext();
  const { rows, counts, subscribed } = await listReminderContacts(ctx, filter, channel);
  const sample = ctx.mode === "preview";
  const href = (c: Channel, show?: ReminderFilter) => `/admin/marketing?channel=${c}${show === "all" ? "&show=all" : ""}`;
  const channelNav = (
    <nav aria-label="Channel" className="mb-4 flex flex-wrap gap-2 border-b border-line">
      {(["email", "whatsapp"] as const).map((c) => (
        <Link key={c} href={href(c)} aria-current={channel === c ? "page" : undefined}
          className={cn("-mb-px inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-semibold", channel === c ? "border-navy text-navy" : "border-transparent text-muted hover:text-navy")}>
          {c === "email" ? "Email" : "WhatsApp"}
        </Link>
      ))}
    </nav>
  );
  if (channel === "email") return <EmailMarketing rows={rows} counts={counts} subscribed={subscribed} filter={filter} sample={sample} channelNav={channelNav} />;
  const tabs: { id: ReminderFilter; label: string }[] = [
    { id: "unfinished", label: `Didn't finish (${counts.unfinished})` },
    { id: "all", label: `Everyone who joined (${counts.all})` },
  ];
  return (
    <>
      <AdminPageHeader
        title="Marketing"
        description="WhatsApp: customers who agreed to hear from you on WhatsApp. Tap Send on WhatsApp: your WhatsApp opens with a friendly message ready. Free, sent from your own phone."
        sample={sample}
      />
      {channelNav}
      <nav aria-label="Filter" className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link key={t.id} href={href("whatsapp", t.id)} aria-current={filter === t.id ? "page" : undefined}
            className={cn("inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold", filter === t.id ? "border-navy bg-navy text-white" : "border-line bg-surface text-navy hover:bg-canvas")}>
            {t.label}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <EmptyState icon={MessageCircle} title={filter === "unfinished" ? "No one to remind right now" : "No one has joined yet"}>
          {filter === "unfinished" ? "When a customer ticks “Send me deals and reminders on WhatsApp” at checkout and leaves without ordering, they appear here." : "Sign-ups from “Get deals on WhatsApp” and the checkout tick box appear here."}
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {rows.map((c) => (
            <li key={c.id} className="rounded-xl border border-line bg-surface p-4 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy">{c.name || "No name given"} · <span className="font-normal text-ink">{formatPhone(c.phone ?? "")}</span></p>
                  <p className="text-sm text-muted">
                    {c.source === "checkout" ? `Ticked at checkout ${formatAccraDate(c.checkoutStartedAt ?? c.consentedAt)}` : `Joined WhatsApp deals ${formatAccraDate(c.consentedAt)}`}
                    {c.lastContactedAt ? ` · Last message ${formatAccraDate(c.lastContactedAt)}` : " · Not messaged yet"}
                  </p>
                </div>
                {c.unsubscribedAt ? <span className="rounded-full bg-canvas px-3 py-1 text-xs font-semibold text-muted">Stopped messages</span>
                  : c.unfinished ? <span className="rounded-full bg-warning-50 px-3 py-1 text-xs font-semibold text-warning">Didn&apos;t finish</span>
                  : c.source === "checkout" ? <span className="rounded-full bg-success-50 px-3 py-1 text-xs font-semibold text-success">Ordered</span> : null}
              </div>
              {c.cart.length ? <p className="mt-2 text-sm text-ink">In their cart: {c.cart.map((i) => (i.quantity > 1 ? `${i.quantity} × ${i.name}` : i.name)).join(", ")}</p> : null}
              {!c.unsubscribedAt ? <div className="mt-3"><ReminderActions id={c.id} sendUrl={whatsappSendUrl(c.phone ?? "", reminderMessage(c))} sample={sample} /></div> : null}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-xs text-muted">Please message each person once or twice at most, and always stop when they ask. Only people who agreed are listed.</p>
    </>
  );
}

function EmailMarketing({ rows, counts, subscribed, filter, sample, channelNav }: { rows: Awaited<ReturnType<typeof listReminderContacts>>["rows"]; counts: Record<ReminderFilter, number>; subscribed: number; filter: ReminderFilter; sample: boolean; channelNav: React.ReactNode }) {
  const blockers = sample ? [] : sendingBlockers();
  const canSend = !sample && blockers.length === 0;
  const tabs: { id: ReminderFilter; label: string }[] = [
    { id: "unfinished", label: `Didn't finish (${counts.unfinished})` },
    { id: "all", label: `All subscribers (${counts.all})` },
  ];
  return (
    <>
      <AdminPageHeader title="Marketing" description="Email: people who signed up for offers in the store or ticked “Email me offers” at checkout." sample={sample}
        actions={sample ? null : <Link href="/admin/marketing/export" className="inline-flex min-h-11 items-center rounded-md border border-line bg-surface px-4 text-sm font-semibold text-navy hover:bg-canvas" prefetch={false}>Download CSV</Link>} />
      {channelNav}
      {blockers.length ? (
        <Notice tone="warning" title="Email sending is not set up yet" className="mb-4">
          Sign-ups are being collected. To send emails, add {blockers.join(", ")}.
        </Notice>
      ) : null}
      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <div>
          <nav aria-label="Filter" className="mb-4 flex flex-wrap gap-2">
            {tabs.map((t) => (
              <Link key={t.id} href={`/admin/marketing?channel=email${t.id === "all" ? "&show=all" : ""}`} aria-current={filter === t.id ? "page" : undefined}
                className={cn("inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold", filter === t.id ? "border-navy bg-navy text-white" : "border-line bg-surface text-navy hover:bg-canvas")}>
                {t.label}
              </Link>
            ))}
          </nav>
          {rows.length === 0 ? (
            <EmptyState icon={IconMail} title={filter === "unfinished" ? "No one to remind right now" : "No subscribers yet"}>
              {filter === "unfinished" ? "When a customer ticks “Email me offers” at checkout and leaves without ordering, they appear here." : "Sign-ups from “Get deals by email” and the checkout tick box appear here."}
            </EmptyState>
          ) : (
            <ul className="grid gap-3">
              {rows.map((c) => {
                const reminded = !!c.lastContactedAt && !!c.checkoutStartedAt && c.lastContactedAt >= c.checkoutStartedAt;
                return (
                  <li key={c.id} className="rounded-xl border border-line bg-surface p-4 shadow-card">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-navy">{c.name ? `${c.name} · ` : ""}<span className="font-normal text-ink">{c.email}</span></p>
                        <p className="text-sm text-muted">
                          {c.source === "checkout" ? `Ticked at checkout ${formatAccraDate(c.checkoutStartedAt ?? c.consentedAt)}` : `Signed up ${formatAccraDate(c.consentedAt)}`}
                          {c.lastContactedAt ? ` · Last email ${formatAccraDate(c.lastContactedAt)}` : ""}
                        </p>
                      </div>
                      {c.unsubscribedAt ? <span className="rounded-full bg-canvas px-3 py-1 text-xs font-semibold text-muted">Unsubscribed</span>
                        : c.unfinished ? <span className="rounded-full bg-warning-50 px-3 py-1 text-xs font-semibold text-warning">Didn&apos;t finish</span>
                        : c.source === "checkout" ? <span className="rounded-full bg-success-50 px-3 py-1 text-xs font-semibold text-success">Ordered</span> : null}
                    </div>
                    {c.cart.length ? <p className="mt-2 text-sm text-ink">In their cart: {c.cart.map((i) => (i.quantity > 1 ? `${i.quantity} × ${i.name}` : i.name)).join(", ")}</p> : null}
                    {c.unfinished && !c.unsubscribedAt ? (
                      <div className="mt-3">{reminded ? <p className="text-sm text-muted">Reminder sent.</p> : <ReminderEmailButton id={c.id} disabled={!canSend} />}</div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <Card className="self-start">
          <CardHeader><CardTitle>Send an offer</CardTitle></CardHeader>
          <CardContent><OfferComposer subscribers={subscribed} disabled={!canSend} /></CardContent>
        </Card>
      </div>
      <p className="mt-6 text-xs text-muted">Every email includes an unsubscribe link and your mailing address. Unsubscribed people are never emailed again.</p>
    </>
  );
}
