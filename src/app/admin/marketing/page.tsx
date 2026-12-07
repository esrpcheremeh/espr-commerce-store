import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { AdminPageHeader } from "@/components/shared/admin-page";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/cn";
import { formatAccraDate } from "@/lib/time/format";
import { formatGhanaPhone } from "@/features/orders/local-orders";
import { listReminderContacts, type ReminderFilter } from "@/features/marketing/server/admin-reminders";
import { reminderMessage, whatsappSendUrl } from "@/features/marketing/reminders";
import { ReminderActions } from "@/features/marketing/components/reminder-actions";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "WhatsApp reminders" };

export default async function AdminMarketingPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const sp = await searchParams;
  const filter: ReminderFilter = sp.show === "all" ? "all" : "unfinished";
  const ctx = await getAdminContext();
  const { rows, counts } = await listReminderContacts(ctx, filter);
  const sample = ctx.mode === "preview";
  const tabs: { id: ReminderFilter; label: string }[] = [
    { id: "unfinished", label: `Didn't finish (${counts.unfinished})` },
    { id: "all", label: `Everyone who joined (${counts.all})` },
  ];
  return (
    <>
      <AdminPageHeader
        title="WhatsApp reminders"
        description="Customers who agreed to hear from you on WhatsApp. Tap Send on WhatsApp: your WhatsApp opens with a friendly message ready. Free, sent from your own phone."
        sample={sample}
      />
      <nav aria-label="Filter" className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link key={t.id} href={t.id === "unfinished" ? "/admin/marketing" : "/admin/marketing?show=all"} aria-current={filter === t.id ? "page" : undefined}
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
                  <p className="font-semibold text-navy">{c.name || "No name given"} · <span className="font-normal text-ink">{formatGhanaPhone(c.phone)}</span></p>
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
              {!c.unsubscribedAt ? <div className="mt-3"><ReminderActions id={c.id} sendUrl={whatsappSendUrl(c.phone, reminderMessage(c))} sample={sample} /></div> : null}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-xs text-muted">Please message each person once or twice at most, and always stop when they ask. Only people who agreed are listed.</p>
    </>
  );
}
