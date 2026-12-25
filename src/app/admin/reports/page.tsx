import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  IconCustomers, IconGrid, IconMail, IconNext, IconOrders, IconRefunds, IconRevenue, IconShipping, IconStock, IconSuccess, IconTime, IconWarning,
} from "@/components/ui/icons";
import { AdminPageHeader, TableFrame } from "@/components/shared/admin-page";
import { FilterTabs } from "@/components/shared/filter-tabs";
import { LOCALE, TIME_ZONE } from "@/config/locale";
import { US_STATES } from "@/config/us-states";
import { formatMoney } from "@/lib/money/format";
import { formatShortDay } from "@/lib/time/format";
import { foldSlices } from "@/features/reporting/chart-data";
import { BarChart } from "@/features/reporting/components/bar-chart";
import { DateRangeMenu } from "@/features/reporting/components/date-range-menu";
import { DonutChart } from "@/features/reporting/components/donut-chart";
import { ShareList } from "@/features/reporting/components/share-list";
import { StatTile } from "@/features/reporting/components/stat-tile";
import { growth, parseRange, periodFor, todayIn } from "@/features/reporting/periods";
import { getCategorySales, getProductSales, getSalesPeriod } from "@/features/reporting/server/dashboard";
import { getFulfilment, getMarketingStats, getProductProfit, getProfit, getSalesByState, getSlowMovers, getTopCustomers } from "@/features/reporting/server/analytics";
import { getDailySalesBetween, getMonthlySales } from "@/features/reporting/server/reporting";
import { getAdminContext } from "@/server/auth/viewer";
import { getDeliveryPromise } from "@/features/reporting/server/delivery-promise";
import { RISK_LABEL, type PromiseSummary } from "@/features/reporting/delivery-promise";

export const metadata = { title: "Analytics" };

const TABS = [
  { value: "sales", label: "Sales" },
  { value: "products", label: "Products" },
  { value: "customers", label: "Customers" },
  { value: "fulfilment", label: "Fulfilment" },
  { value: "marketing", label: "Marketing" },
] as const;
type Tab = (typeof TABS)[number]["value"];

const money = (cents: number) => formatMoney(String(Math.round(cents)));
const STATE_NAME = new Map<string, string>(US_STATES.map(([code, name]) => [code, name]));
const duration = (h: number | null) => (h === null ? "No data yet" : h >= 24 ? `${(h / 24).toFixed(1)} days` : `${h.toFixed(1)} hours`);

/**
 * Analytics (owner-approved plan 2026-12-23): one period filter and contextual tabs instead of one long
 * page. Every figure comes from the database (US Eastern business days); growth only with a previous figure.
 */
export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string; tab?: string }> }) {
  const sp = await searchParams;
  const days = parseRange(sp.range);
  const tab: Tab = TABS.some((t) => t.value === sp.tab) ? (sp.tab as Tab) : "sales";
  const p = periodFor(days, todayIn(TIME_ZONE));
  const ctx = await getAdminContext();
  const href = (t: Tab) => `/admin/reports?${new URLSearchParams({ ...(t === "sales" ? {} : { tab: t }), ...(days === 14 ? {} : { range: String(days) }) }).toString()}`.replace(/\?$/, "");
  const vs = `vs previous ${days} days`;
  const [now, before] = await Promise.all([getSalesPeriod(ctx, p.from, p.to), getSalesPeriod(ctx, p.prevFrom, p.prevTo)]);

  return (
    <>
      <AdminPageHeader title="Analytics" description="Sales, products, customers, fulfilment and marketing from your store's records. US Eastern business days." actions={<DateRangeMenu value={days} />} />
      <FilterTabs label="Analytics sections" active={tab} items={TABS.map((t) => ({ value: t.value, label: t.label, href: href(t.value) }))} />
      {tab === "sales" ? <SalesTab ctx={ctx} p={p} now={now} before={before} vs={vs} /> : null}
      {tab === "products" ? <ProductsTab ctx={ctx} p={p} /> : null}
      {tab === "customers" ? <CustomersTab ctx={ctx} p={p} now={now} before={before} vs={vs} /> : null}
      {tab === "fulfilment" ? <FulfilmentTab ctx={ctx} p={p} /> : null}
      {tab === "marketing" ? <MarketingTab ctx={ctx} p={p} /> : null}
    </>
  );
}

type Ctx = Awaited<ReturnType<typeof getAdminContext>>;
type P = ReturnType<typeof periodFor>;
type S = Awaited<ReturnType<typeof getSalesPeriod>>;

async function SalesTab({ ctx, p, now, before, vs }: { ctx: Ctx; p: P; now: S; before: S; vs: string }) {
  const [daily, states, categories, monthly, profit] = await Promise.all([getDailySalesBetween(ctx, p.from, p.to), getSalesByState(ctx, p.from, p.to), getCategorySales(ctx, p.from, p.to), getMonthlySales(ctx), getProfit(ctx, p.from, p.to)]);
  const margin = profit.costedMerchandisePesewas > 0 ? (profit.grossProfitPesewas / profit.costedMerchandisePesewas) * 100 : null;
  const slices = foldSlices(categories.map((c) => ({ key: c.categoryId ?? "none", label: c.name, value: c.valuePesewas, display: money(c.valuePesewas) })), 4, money);
  return (
    <div className="space-y-4 md:space-y-5">
      <section aria-label="Sales figures" className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-6">
        <StatTile tone="feature" label="Net collections" value={money(now.netPesewas)} icon={IconRevenue} growth={growth(now.netPesewas, before.netPesewas)} comparison={vs} />
        <StatTile label="Gross collections" value={money(now.grossPesewas)} icon={IconRevenue} growth={growth(now.grossPesewas, before.grossPesewas)} comparison={vs} />
        <StatTile label="Refunds" value={money(now.refundsPesewas)} icon={IconRefunds} hint={now.grossPesewas ? `${Math.round((now.refundsPesewas / now.grossPesewas) * 100)}% of gross` : undefined} href="/admin/orders?status=cancelled" />
        <StatTile label="Paid orders" value={String(now.paidOrders)} icon={IconOrders} growth={growth(now.paidOrders, before.paidOrders)} comparison={vs} href="/admin/orders" />
        <StatTile label="Average order value" value={money(now.averageOrderPesewas)} icon={IconStock} growth={growth(now.averageOrderPesewas, before.averageOrderPesewas)} comparison={vs} />
        <StatTile label="Items sold" value={String(now.itemsSold)} icon={IconGrid} growth={growth(now.itemsSold, before.itemsSold)} comparison={vs} />
      </section>
      <section aria-label="Profit" className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {profit.costedLines > 0 ? (
          <>
            <StatTile tone="good" label="Gross profit" title="Line value minus recorded cost, before shipping, tax and discounts" value={money(profit.grossProfitPesewas)} icon={IconRevenue} hint="Before shipping, tax and discounts" />
            <StatTile label="Margin" value={margin === null ? "—" : `${margin.toFixed(1)}%`} icon={IconStock} hint={`On ${money(profit.costedMerchandisePesewas)} of sales`} />
            <StatTile label="Cost recorded" value={`${profit.costedLines} of ${profit.lines}`} icon={IconGrid} hint="Order lines with a cost" href="/admin/products" />
          </>
        ) : (
          <p className="col-span-full rounded-xl border border-line-soft bg-surface p-3 text-sm text-muted">
            Profit appears once you add a cost to your products (Products, then Pricing &amp; Stock). It counts orders placed after the cost is recorded.
          </p>
        )}
      </section>
      <Card>
        <CardHeader><div><CardTitle>Net collections per day</CardTitle><p className="text-xs text-muted">Settled payments minus refunds, last {p.days} days</p></div></CardHeader>
        <CardContent>
          <BarChart title={`Net collections per day, last ${p.days} days`} valueLabel="Net collections" data={daily.map((d) => ({ key: d.date, label: formatShortDay(d.date), value: Number(d.netPesewas) / 100, display: formatMoney(d.netPesewas) }))} />
        </CardContent>
      </Card>
      <div className="grid gap-4 md:gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader><div><CardTitle>Sales by state</CardTitle><p className="text-xs text-muted">Order value by delivery state</p></div></CardHeader>
          <CardContent>
            <ShareList label="Sales by state" empty="No paid orders in this period."
              rows={states.slice(0, 10).map((s) => ({ key: s.state, label: STATE_NAME.get(s.state) ?? s.state, value: s.valuePesewas, display: money(s.valuePesewas), detail: `${s.orders} order${s.orders === 1 ? "" : "s"}` }))} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><div><CardTitle>Sales by category</CardTitle><p className="text-xs text-muted">Merchandise value</p></div></CardHeader>
          <CardContent>
            {slices.length ? <DonutChart slices={slices} title={`Sales by category, last ${p.days} days`} centerLabel="Total" centerValue={money(categories.reduce((s, c) => s + c.valuePesewas, 0))} />
              : <p className="py-6 text-center text-sm text-muted">No paid orders in this period.</p>}
          </CardContent>
        </Card>
      </div>
      <section aria-labelledby="monthly"><h2 id="monthly" className="mb-3 text-lg font-bold text-navy">By month</h2>
        {monthly.length ? (
          <TableFrame label="Monthly collections">
            <thead><tr><th scope="col">Month</th><th scope="col" className="text-right">Gross</th><th scope="col" className="text-right">Refunds</th><th scope="col" className="text-right">Net</th></tr></thead>
            <tbody>{monthly.map((m) => <tr key={m.month}><td>{m.month}</td><td className="text-right tabular-nums">{formatMoney(m.grossPesewas)}</td><td className="text-right tabular-nums">{formatMoney(m.refundsPesewas)}</td><td className="text-right font-semibold tabular-nums">{formatMoney(m.netPesewas)}</td></tr>)}</tbody>
          </TableFrame>
        ) : <p className="text-sm text-muted">No settled payments yet.</p>}
      </section>
    </div>
  );
}

function Thumb({ src }: { src: string | null }) {
  return (
    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line-soft bg-surface">
      {/* eslint-disable-next-line @next/next/no-img-element -- remote product photos, as in the product list */}
      {src ? <img src={src} alt="" className="size-full object-contain" loading="lazy" /> : <IconGrid aria-hidden className="size-5 text-muted" />}
    </span>
  );
}

async function ProductsTab({ ctx, p }: { ctx: Ctx; p: P }) {
  const [best, slow, profits] = await Promise.all([getProductSales(ctx, p.from, p.to, 10), getSlowMovers(ctx, p.from, p.to, 10), getProductProfit(ctx, p.from, p.to, 10)]);
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <Card className="xl:col-span-2">
        <CardHeader><div><CardTitle>Profit by product</CardTitle><p className="text-xs text-muted">Order lines with a recorded cost, last {p.days} days</p></div></CardHeader>
        <CardContent>
          <ShareList label="Profit by product" empty="No sales with a recorded cost in this period. Add costs under Products to see profit."
            rows={profits.map((r) => ({ key: r.productId ?? r.name, label: r.name, value: Math.max(r.profitPesewas, 0), display: money(r.profitPesewas),
              detail: `${r.units} sold · ${money(r.merchandisePesewas)} sales · ${r.merchandisePesewas ? ((r.profitPesewas / r.merchandisePesewas) * 100).toFixed(1) : "0"}% margin`,
              href: r.productId ? `/admin/products/${r.productId}/edit?step=3` : undefined }))} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader><div><CardTitle>Best sellers</CardTitle><p className="text-xs text-muted">Units sold, last {p.days} days</p></div></CardHeader>
        <CardContent>
          {best.length ? (
            <ol className="divide-y divide-line-soft">
              {best.map((b, i) => (
                <li key={b.productId ?? b.name}>
                  <Link href={b.productId ? `/admin/products/${b.productId}/edit` : "/admin/products"} className="flex items-center gap-3 rounded-md py-2 hover:bg-canvas-admin">
                    <span className="w-5 text-center text-xs font-bold text-muted tabular-nums">{i + 1}</span><Thumb src={b.imageUrl} />
                    <span className="min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere]">{b.name}<span className="block text-xs text-muted">{money(b.valuePesewas)}</span></span>
                    <span className="shrink-0 rounded-full bg-success-50 px-2.5 py-1 text-xs font-bold text-success tabular-nums">{b.units} sold</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : <p className="py-6 text-center text-sm text-muted">No paid orders in this period.</p>}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><div><CardTitle>Slow movers</CardTitle><p className="text-xs text-muted">On sale, in stock, no sales in the last {p.days} days</p></div></CardHeader>
        <CardContent>
          {slow.length ? (
            <ul className="divide-y divide-line-soft">
              {slow.map((s) => (
                <li key={s.productId}>
                  <Link href={`/admin/products/${s.productId}/edit`} className="flex items-center gap-3 rounded-md py-2 hover:bg-canvas-admin">
                    <Thumb src={s.imageUrl} />
                    <span className="min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere]">{s.name}<span className="block text-xs text-muted">{s.stock} in stock · {money(s.stockValuePesewas)} at retail</span></span>
                    <IconNext aria-hidden className="size-4 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="flex items-center justify-center gap-2 py-6 text-sm text-success"><IconSuccess aria-hidden className="size-4" />Every product on sale sold in this period.</p>}
        </CardContent>
      </Card>
    </div>
  );
}

async function CustomersTab({ ctx, p, now, before, vs }: { ctx: Ctx; p: P; now: S; before: S; vs: string }) {
  const top = await getTopCustomers(ctx, p.from, p.to, 10);
  const repeatShare = now.customers ? Math.round((now.returningCustomers / now.customers) * 100) : null;
  return (
    <div className="space-y-4 md:space-y-5">
      <section aria-label="Customer figures" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile tone="feature" label="Customers who bought" value={String(now.customers)} icon={IconCustomers} growth={growth(now.customers, before.customers)} comparison={vs} href="/admin/customers" />
        <StatTile label="New customers" value={String(now.newCustomers)} icon={IconCustomers} growth={growth(now.newCustomers, before.newCustomers)} comparison={vs} />
        <StatTile label="Returning customers" value={String(now.returningCustomers)} icon={IconCustomers} growth={growth(now.returningCustomers, before.returningCustomers)} comparison={vs} />
        <StatTile label="Repeat share" value={repeatShare === null ? "—" : `${repeatShare}%`} icon={IconStock} hint="Of customers who bought" />
      </section>
      <Card>
        <CardHeader><div><CardTitle>Top customers</CardTitle><p className="text-xs text-muted">By order value, last {p.days} days</p></div></CardHeader>
        <CardContent>
          <ShareList label="Top customers" empty="No paid orders in this period."
            rows={top.map((c) => ({ key: c.userId, label: c.name, value: c.valuePesewas, display: money(c.valuePesewas), detail: `${c.orders} order${c.orders === 1 ? "" : "s"}${c.isNew ? " · New customer" : " · Returning"}`, href: `/admin/customers?q=${encodeURIComponent(c.name)}` }))} />
        </CardContent>
      </Card>
    </div>
  );
}

async function FulfilmentTab({ ctx, p }: { ctx: Ctx; p: P }) {
  const [f, promise] = await Promise.all([getFulfilment(ctx, p.from, p.to), getDeliveryPromise(ctx, p.from, p.to).catch(() => null)]);
  const waiting = f.confirmed + f.processing;
  const rows = [
    { key: "waiting", label: "Waiting to ship", value: waiting, href: "/admin/orders?status=confirmed" },
    { key: "shipped", label: "On the way", value: f.shipped, href: "/admin/orders?status=shipped" },
    { key: "delivered", label: "Delivered", value: f.delivered, href: "/admin/orders?status=delivered" },
    { key: "cancelled", label: "Cancelled", value: f.cancelled, href: "/admin/orders?status=cancelled" },
  ];
  return (
    <div className="space-y-4 md:space-y-5">
      <section aria-label="Fulfilment figures" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile tone="feature" label="Paid orders" value={String(f.paid)} icon={IconOrders} hint={`Last ${p.days} days`} href="/admin/orders" />
        <StatTile tone={waiting ? "alert" : "good"} label="Waiting to ship" value={String(waiting)} icon={waiting ? IconWarning : IconShipping} hint={waiting ? "Paid, not yet shipped" : "Nothing waiting"} href="/admin/orders?status=confirmed" />
        <StatTile label="Average time to ship" value={duration(f.hoursToShip)} icon={IconTime} hint="From payment to shipped" />
        <StatTile label="Average delivery time" value={duration(f.hoursToDeliver)} icon={IconShipping} hint="From shipped to delivered" />
      </section>
      <Card>
        <CardHeader><div><CardTitle>Where paid orders are now</CardTitle><p className="text-xs text-muted">Orders paid in the last {p.days} days, by current status</p></div></CardHeader>
        <CardContent>
          <ShareList label="Orders by status" empty="No paid orders in this period."
            rows={f.paid ? rows.map((r) => ({ key: r.key, label: r.label, value: r.value, display: `${r.value} · ${Math.round((r.value / f.paid) * 100)}%`, href: r.href })) : []} />
        </CardContent>
      </Card>
      {promise ? <DeliveryPromise s={promise} days={p.days} /> : null}
    </div>
  );
}

async function MarketingTab({ ctx, p }: { ctx: Ctx; p: P }) {
  const m = await getMarketingStats(ctx, p.from, p.to);
  return (
    <div className="space-y-4 md:space-y-5">
      <section aria-label="Marketing figures" className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatTile tone="feature" label="New sign-ups" value={String(m.signUps)} icon={IconMail} hint={`${m.subscribers} subscribed in total`} href="/admin/marketing?channel=email&show=all" />
        <StatTile label="Unsubscribes" value={String(m.unsubscribes)} icon={IconMail} hint={`Last ${p.days} days`} />
        <StatTile label="Checkouts started" value={String(m.checkoutsStarted)} icon={IconOrders} hint="By people who asked for offers" />
        <StatTile tone={m.abandoned ? "alert" : "good"} label="Abandoned checkouts" value={String(m.abandoned)} icon={m.abandoned ? IconWarning : IconSuccess} hint={m.abandoned ? "No order placed afterwards" : "None in this period"} href="/admin/marketing?channel=email" />
        <StatTile label="Reminders sent" value={String(m.remindersSent)} icon={IconMail} hint="Checkout reminder emails" />
      </section>
      <p className="text-xs text-muted">Email opens, clicks and ad results are not tracked yet, so they are not shown.</p>
    </div>
  );
}

const promiseDay = (d: Date) => d.toLocaleDateString(LOCALE, { weekday: "short", month: "short", day: "numeric", timeZone: TIME_ZONE });

/** Delivery promise check (owner 2026-12-25): on-time rate and open orders at risk of missing the window promised at checkout. */
function DeliveryPromise({ s, days }: { s: PromiseSummary; days: number }) {
  return (
    <section aria-labelledby="promise-h" className="space-y-3" data-testid="delivery-promise">
      <div>
        <h2 id="promise-h" className="text-base font-bold text-navy">Delivery promise</h2>
        <p className="text-xs text-muted">Against the delivery window each customer saw at checkout (shipping policy, from payment).{s.testOrders ? ` ${s.testOrders} store-made test order${s.testOrders === 1 ? " is" : "s are"} not counted.` : ""}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile tone="feature" label="On-time delivery" value={s.onTimeRate === null ? "No data yet" : `${s.onTimeRate}%`} icon={IconSuccess} hint={`Delivered in the last ${days} days`} />
        <StatTile label="Delivered on time" value={`${s.onTime} of ${s.delivered}`} icon={IconShipping} hint="By the last promised day" href="/admin/orders?status=delivered" />
        <StatTile tone={s.late ? "alert" : "good"} label="Delivered late" value={String(s.late)} icon={s.late ? IconWarning : IconSuccess} hint={s.late ? "After the promised day" : "None late"} />
        <StatTile tone={s.atRisk.length ? "alert" : "good"} label="At risk now" value={String(s.atRisk.length)} icon={s.atRisk.length ? IconWarning : IconSuccess} hint={s.atRisk.length ? "Open orders, listed below" : "All open orders on track"} />
      </div>
      <Card>
        <CardHeader><div><CardTitle>Orders at risk</CardTitle><p className="text-xs text-muted">Late, due within a day, or not shipped by the end of processing</p></div></CardHeader>
        <CardContent>
          {s.atRisk.length ? (
            <ul className="divide-y divide-line-soft" data-testid="promise-at-risk">
              {s.atRisk.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 hover:bg-canvas-admin">
                    <span className="w-24 shrink-0 font-semibold text-navy">#{o.number}</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-ink">{o.place || "No address"} · {o.status === "shipped" ? "On the way" : "Not shipped"}</span>
                    <span className="text-xs text-muted">Promised by {promiseDay(o.promised)}</span>
                    <span className={o.reason === "late" ? "rounded-full bg-danger/10 px-2 py-0.5 text-[0.6875rem] font-bold text-danger" : "rounded-full bg-accent-50 px-2 py-0.5 text-[0.6875rem] font-bold text-accent-700"}>{RISK_LABEL[o.reason]}</span>
                    <IconNext aria-hidden className="size-4 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="py-4 text-center text-sm text-muted">No open orders are at risk of missing their promised date.</p>}
        </CardContent>
      </Card>
    </section>
  );
}
