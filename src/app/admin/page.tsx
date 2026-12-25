import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  IconCustomers, IconGrid, IconIncrease, IconInventory, IconMail, IconNext, IconOrders, IconRating, IconRevenue, IconShipping, IconStock, IconWarning,
} from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { TIME_ZONE } from "@/config/locale";
import { formatMoney } from "@/lib/money/format";
import { formatStoreDate, formatShortDay } from "@/lib/time/format";
import { foldSlices } from "@/features/reporting/chart-data";
import { DonutChart } from "@/features/reporting/components/donut-chart";
import { StatTile } from "@/features/reporting/components/stat-tile";
import { InsightsCard } from "@/features/reporting/components/insights-card";
import { TodayCard } from "@/features/reporting/components/today-card";
import { buildToday } from "@/features/reporting/today";
import { getTodayInput } from "@/features/reporting/server/today";
import { TrendCard } from "@/features/reporting/components/trend-card";
import { WelcomeBanner } from "@/features/reporting/components/welcome-banner";
import { firstName, greeting, growth, parseRange, periodFor, todayIn } from "@/features/reporting/periods";
import { getAttention, getCategorySales, getProductSales, getSalesPeriod, getViewerName } from "@/features/reporting/server/dashboard";
import { getDailySalesBetween, getOverview } from "@/features/reporting/server/reporting";
import { getFulfilment, getSalesByState, getSlowMovers } from "@/features/reporting/server/analytics";
import { buildInsights } from "@/features/reporting/insights";
import { US_STATES } from "@/config/us-states";
import { OrderStatusBadge } from "@/features/orders/components/order-status-badge";
import { listAdminOrders } from "@/features/orders/server/admin-orders";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Dashboard" };

const money = (cents: number) => formatMoney(String(Math.round(cents)));
const STATE_NAME = new Map<string, string>(US_STATES.map(([code, n]) => [code, n]));

/**
 * Admin dashboard (owner mockup 2026-12-23). Every figure comes from the database: period figures from
 * admin_sales_period / admin_product_sales / admin_category_sales, the chart from v_daily_sales, counts
 * from v_business_overview and v_low_stock. Growth is shown only when the previous period has a figure.
 */
export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const sp = await searchParams;
  const days = parseRange(sp.range);
  const p = periodFor(days, todayIn(TIME_ZONE));
  const ctx = await getAdminContext();
  const [name, overview, attention, now, before, daily, best, categories, recent, states, fulfilment, slow, todayInput] = await Promise.all([
    getViewerName(ctx), getOverview(ctx), getAttention(ctx),
    getSalesPeriod(ctx, p.from, p.to), getSalesPeriod(ctx, p.prevFrom, p.prevTo),
    getDailySalesBetween(ctx, p.from, p.to), getProductSales(ctx, p.from, p.to, 5), getCategorySales(ctx, p.from, p.to),
    listAdminOrders(ctx, { page: 1 }),
    getSalesByState(ctx, p.from, p.to).catch(() => []), getFulfilment(ctx, p.from, p.to).catch(() => null), getSlowMovers(ctx, p.from, p.to, 100).catch(() => []),
    getTodayInput(ctx).catch(() => null),
  ]);
  const today = todayInput ? buildToday(todayInput) : null;
  const top = best[0];
  const insights = buildInsights({
    days, net: now.netPesewas, netBefore: before.netPesewas, orders: now.paidOrders, ordersBefore: before.paidOrders,
    newCustomers: now.newCustomers, returningCustomers: now.returningCustomers,
    topState: states[0] ? { name: STATE_NAME.get(states[0].state) ?? states[0].state, valuePesewas: states[0].valuePesewas } : null,
    totalStateValuePesewas: states.reduce((s, x) => s + x.valuePesewas, 0),
    bestSeller: top ? { name: top.name, units: top.units, href: top.productId ? `/admin/products/${top.productId}/edit` : "/admin/products" } : null,
    slowMovers: slow.length, lowStock: attention.lowStock, toShip: attention.toShip, hoursToShip: fulfilment?.hoursToShip ?? null, formatMoney: money,
  });
  const vs = `vs previous ${days} days`;
  const rangeQs = days === 14 ? "" : `?range=${days}`;
  const slices = foldSlices(categories.map((c) => ({ key: c.categoryId ?? "none", label: c.name, value: c.valuePesewas, display: money(c.valuePesewas) })), 4, money);
  const categoryTotal = categories.reduce((s, c) => s + c.valuePesewas, 0);

  const work = [
    { n: attention.toShip, label: "to ship", href: "/admin/orders?status=confirmed", aria: "paid orders waiting to ship" },
    { n: attention.awaitingPayment, label: "unpaid", href: "/admin/orders?status=pending", aria: "orders awaiting payment" },
    { n: attention.lowStock, label: "low stock", href: "/admin/inventory?filter=low", aria: "items at or below the reorder level" },
  ].filter((w) => w.n > 0);
  const short = "[@media(min-width:1280px)_and_(max-height:800px)]:hidden";

  return (
    <div className="space-y-3">
      <WelcomeBanner greeting={greeting(TIME_ZONE)} name={firstName(name)} range={days}>
        {work.length ? (
          <nav aria-label="Needs attention" className="flex flex-wrap gap-2">
            {work.map((w) => (
              <Link key={w.href} href={w.href} aria-label={`${w.n} ${w.aria}`} className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-accent/25 bg-accent-50 pr-2.5 pl-1 text-xs font-semibold whitespace-nowrap text-accent-700 hover:border-accent/50">
                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-1.5 font-bold text-white tabular-nums">{w.n}</span>{w.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </WelcomeBanner>

      {today ? <TodayCard items={today} /> : null}

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatTile tone="feature" label="Net collections" value={money(now.netPesewas)} icon={IconRevenue} growth={growth(now.netPesewas, before.netPesewas)} comparison={vs} href={`/admin/reports${rangeQs}`} />
        <StatTile label="Paid orders" value={String(now.paidOrders)} icon={IconOrders} growth={growth(now.paidOrders, before.paidOrders)} comparison={vs} href="/admin/orders" />
        <StatTile label="Customers" title="Customers who bought in this period" value={String(now.customers)} icon={IconCustomers} growth={growth(now.customers, before.customers)} comparison={vs} href="/admin/customers" />
        <StatTile label="Avg. order value" title="Average order value" value={money(now.averageOrderPesewas)} icon={IconStock} growth={growth(now.averageOrderPesewas, before.averageOrderPesewas)} comparison={vs} href={`/admin/reports${rangeQs}`} />
        <StatTile label="Active products" value={String(overview.activeProducts)} icon={IconGrid} hint="On sale in the store" href="/admin/products?status=active" />
        {overview.lowStockVariants > 0
          ? <StatTile tone="alert" label="Low stock" value={String(overview.lowStockVariants)} icon={IconWarning} hint="At or below reorder level" href="/admin/inventory?filter=low" />
          : <StatTile tone="good" label="Low stock" value="0" icon={IconInventory} hint="All items above threshold" href="/admin/inventory" />}
      </section>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.78fr)]">
        <TrendCard
          className="md:col-span-2 xl:col-span-1"
          days={days}
          series={[
            { id: "net", label: "Net collections", axis: "money", total: money(now.netPesewas), data: daily.map((d) => ({ key: d.date, label: formatShortDay(d.date), value: Number(d.netPesewas) / 100, display: formatMoney(d.netPesewas) })) },
            { id: "orders", label: "Paid orders", axis: "count", total: String(now.paidOrders), data: daily.map((d) => ({ key: d.date, label: formatShortDay(d.date), value: d.orders, display: `${d.orders} order${d.orders === 1 ? "" : "s"}` })) },
          ]}
          summary={[
            { label: "Gross collections", value: money(now.grossPesewas) },
            { label: "Refunds", value: money(now.refundsPesewas) },
            { label: "Items sold", value: String(now.itemsSold) },
            { label: "New / returning", value: `${now.newCustomers} / ${now.returningCustomers}` },
          ]}
        />
        <Card>
          <CardHeader>
            <div><CardTitle>Sales by category</CardTitle><p className="text-xs text-muted">Merchandise value, last {days} days</p></div>
            <Link href={`/admin/reports${rangeQs}`} className="inline-flex min-h-8 items-center gap-0.5 text-xs font-semibold text-royal hover:underline">Analytics<IconNext aria-hidden className="size-4" /></Link>
          </CardHeader>
          <CardContent>
            {slices.length ? <DonutChart slices={slices} title={`Sales by category, last ${days} days`} centerLabel="Total" centerValue={money(categoryTotal)} />
              : <p className="py-6 text-center text-sm text-muted">No sales in this period yet.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Quick actions</CardTitle></CardHeader>
          <CardContent>
            <ul className="grid grid-cols-2 gap-2">
              {[
                { href: "/admin/products/new", label: "Add product", icon: IconIncrease },
                { href: "/admin/inventory", label: "Manage inventory", icon: IconInventory },
                { href: "/admin/orders?status=confirmed", label: "Ship orders", icon: IconShipping },
                { href: "/admin/marketing?channel=email", label: "Send offer", icon: IconMail },
              ].map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg border border-line-soft bg-surface px-1.5 py-1.5 text-center text-xs leading-tight font-semibold text-navy hover:border-royal/40 hover:bg-canvas-admin">
                    <Icon aria-hidden className="size-4 text-accent" strokeWidth={1.75} />{label}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2"><IconRating aria-hidden className="size-4 text-accent" strokeWidth={1.75} /><CardTitle>Best sellers</CardTitle></div>
            <Link href={`/admin/reports${days === 14 ? "?tab=products" : `${rangeQs}&tab=products`}`} className="inline-flex min-h-8 items-center gap-0.5 text-xs font-semibold text-royal hover:underline">View report<IconNext aria-hidden className="size-4" /></Link>
          </CardHeader>
          <CardContent>
            {best.length ? (
              <ol className="divide-y divide-line-soft">
                {best.slice(0, 4).map((b, i) => {
                  const row = (
                    <>
                      <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-navy-50 text-[0.6875rem] font-bold text-navy">{i + 1}</span>
                      <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line-soft bg-surface">
                        {/* eslint-disable-next-line @next/next/no-img-element -- product photos are remote; matches the product list */}
                        {b.imageUrl ? <img src={b.imageUrl} alt="" className="size-full object-contain" loading="lazy" /> : <IconGrid aria-hidden className="size-4 text-muted" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink" title={b.name}>{b.name}</span>
                      <span className="shrink-0 rounded-full bg-success-50 px-2 py-0.5 text-xs font-bold text-success tabular-nums">{b.units} sold</span>
                    </>
                  );
                  return (
                    <li key={b.productId ?? b.name} className={i === 3 ? short : undefined}>
                      {b.productId
                        ? <Link href={`/admin/products/${b.productId}/edit`} className="flex min-h-10 items-center gap-2.5 rounded-md py-1 hover:bg-canvas-admin [@media(min-width:1280px)_and_(max-height:800px)]:min-h-9">{row}</Link>
                        : <div className="flex min-h-10 items-center gap-2.5 py-1">{row}</div>}
                    </li>
                  );
                })}
              </ol>
            ) : <p className="py-6 text-center text-sm text-muted">No paid orders in the last {days} days.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2"><IconOrders aria-hidden className="size-4 text-accent" strokeWidth={1.75} /><CardTitle>Recent orders</CardTitle></div>
            <Link href="/admin/orders" className="inline-flex min-h-8 items-center gap-0.5 text-xs font-semibold text-royal hover:underline">View all orders<IconNext aria-hidden className="size-4" /></Link>
          </CardHeader>
          <CardContent>
            {recent.rows.length ? (
              <table className="w-full table-fixed text-sm">
                <caption className="sr-only">Recent orders</caption>
                <thead>
                  <tr className="text-left text-[0.6875rem] font-semibold text-muted">
                    <th scope="col" className="w-[4.5rem] pb-1 font-semibold">Order</th>
                    <th scope="col" className="pb-1 font-semibold">Customer</th>
                    <th scope="col" className="w-20 pb-1 text-right font-semibold">Amount</th>
                    <th scope="col" className="hidden w-[6.5rem] pb-1 pl-3 font-semibold sm:table-cell">Status</th>
                    <th scope="col" className="hidden w-[5.5rem] pb-1 text-right font-semibold 2xl:table-cell">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {recent.rows.slice(0, 4).map((o, i) => (
                    <tr key={o.id} className={cn("h-10 hover:bg-canvas-admin [@media(min-width:1280px)_and_(max-height:800px)]:h-9", i === 3 && short)}>
                      <td><Link href={`/admin/orders/${o.id}`} className="font-semibold text-navy hover:underline">#{o.orderNumber}</Link></td>
                      <td className="truncate text-ink" title={o.customer}>{o.customer}</td>
                      <td className="text-right font-semibold tabular-nums">{formatMoney(o.totalPesewas)}</td>
                      <td className="hidden pl-3 sm:table-cell"><OrderStatusBadge status={o.status} audience="admin" /></td>
                      <td className="hidden text-right text-xs whitespace-nowrap text-muted 2xl:table-cell">{formatStoreDate(o.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="py-6 text-center text-sm text-muted">Orders appear here as soon as customers check out.</p>}
          </CardContent>
        </Card>

        <InsightsCard insights={insights.slice(0, 3)} stacked hideFrom={2} hideClass={short} className="md:col-span-2 xl:col-span-1" />
      </div>
    </div>
  );
}
