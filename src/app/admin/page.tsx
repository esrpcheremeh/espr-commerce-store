import Link from "next/link";
import { AlertTriangle, Banknote, Boxes, Clock, Package, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { AdminPageHeader } from "@/components/shared/admin-page";
import { formatMoney } from "@/lib/money/format";
import { formatShortDay } from "@/lib/time/format";
import { BarChart } from "@/features/reporting/components/bar-chart";
import { StatTile } from "@/features/reporting/components/stat-tile";
import { getDailySales, getOverview, getTopProducts } from "@/features/reporting/server/reporting";
import { getInventory } from "@/features/inventory/server/inventory";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Overview" };

export default async function AdminOverviewPage() {
  const ctx = await getAdminContext();
  const [overview, daily, low, top] = await Promise.all([getOverview(ctx), getDailySales(ctx, 14), getInventory(ctx, { lowOnly: true }), getTopProducts(ctx, 5)]);
  const sample = ctx.mode === "preview";
  const period = daily.reduce((s, d) => s + BigInt(d.netPesewas), 0n);
  return (
    <>
      <AdminPageHeader title="Overview" description="What needs attention today, then how sales are going." sample={sample} />

      {overview.pendingOrders > 0 || low.length > 0 ? (
        <section aria-labelledby="attention" className="mb-6">
          <h2 id="attention" className="sr-only">Needs attention</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {overview.pendingOrders > 0 ? (
              <Notice tone="warning" title={`${overview.pendingOrders} order${overview.pendingOrders === 1 ? "" : "s"} awaiting payment`}>
                <Link href="/admin/orders?status=pending" className="font-semibold text-navy underline">Review pending orders</Link>
              </Notice>
            ) : null}
            {low.length > 0 ? (
              <Notice tone="warning" title={`${low.length} item${low.length === 1 ? "" : "s"} at or below the reorder level`}>
                <Link href="/admin/inventory?filter=low" className="font-semibold text-navy underline">Check inventory</Link>
              </Notice>
            ) : null}
          </div>
        </section>
      ) : null}

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Net collections" value={formatMoney(overview.netCollectionsPesewas)} hint="All time, payments minus refunds" icon={Banknote} href="/admin/reports" />
        <StatTile label="Orders" value={String(overview.totalOrders)} hint={`${overview.deliveredOrders} delivered`} icon={Package} href="/admin/orders" />
        <StatTile label="Pending" value={String(overview.pendingOrders)} hint="Awaiting payment" icon={Clock} href="/admin/orders?status=pending" tone={overview.pendingOrders ? "attention" : "default"} />
        <StatTile label="Customers who bought" value={String(overview.purchasingCustomers)} icon={Users} href="/admin/customers" />
        <StatTile label="Active products" value={String(overview.activeProducts)} icon={Boxes} href="/admin/products" />
        <StatTile label="Low stock" value={String(overview.lowStockVariants)} hint="At or below threshold" icon={AlertTriangle} href="/admin/inventory?filter=low" tone={overview.lowStockVariants ? "attention" : "default"} />
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Net collections, last 14 days</CardTitle>
              <p className="text-xs text-muted">Settled payments minus refunds, by Accra business day. Source: v_daily_sales.</p>
            </div>
            <p className="text-lg font-bold text-navy tabular-nums">{formatMoney(period)}</p>
          </CardHeader>
          <CardContent>
            <BarChart
              title="Net collections per day, last 14 days"
              valueLabel="Net collections"
              data={daily.map((d) => ({ key: d.date, label: formatShortDay(d.date), value: Number(d.netPesewas) / 100, display: formatMoney(d.netPesewas) }))}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Best sellers</CardTitle><Link href="/admin/reports" className="text-sm font-semibold text-navy hover:underline">Reports</Link></CardHeader>
          <CardContent>
            {top.length ? (
              <ol className="space-y-3">
                {top.map((t, i) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate"><span className="mr-2 text-muted tabular-nums">{i + 1}.</span>{t.name}</span>
                    <span className="shrink-0 font-semibold tabular-nums">{t.units} sold</span>
                  </li>
                ))}
              </ol>
            ) : <p className="text-sm text-muted">No delivered orders yet. Best sellers appear after the first deliveries.</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
