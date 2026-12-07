import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminPageHeader, TableFrame } from "@/components/shared/admin-page";
import { FilterTabs } from "@/components/shared/filter-tabs";
import { formatMoney } from "@/lib/money/format";
import { formatShortDay } from "@/lib/time/format";
import { BarChart } from "@/features/reporting/components/bar-chart";
import { getDailySales, getMonthlySales, getSalesByCategory, getTopProducts } from "@/features/reporting/server/reporting";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Sales & Reports" };

const RANGES = { "7": 7, "30": 30, "90": 90 } as const;

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const sp = await searchParams;
  const key = (sp.range && sp.range in RANGES ? sp.range : "30") as keyof typeof RANGES;
  const days = RANGES[key];
  const ctx = await getAdminContext();
  const [daily, monthly, top, byCategory] = await Promise.all([getDailySales(ctx, days), getMonthlySales(ctx), getTopProducts(ctx, 10), getSalesByCategory(ctx)]);
  const gross = daily.reduce((s, d) => s + BigInt(d.grossPesewas), 0n);
  const refunds = daily.reduce((s, d) => s + BigInt(d.refundsPesewas), 0n);
  const net = gross - refunds;
  const orders = daily.reduce((s, d) => s + d.orders, 0);
  return (
    <>
      <AdminPageHeader title="Sales & Reports" description="Cash collected from settled payments, net of refunds. Profit is shown only once product costs are recorded." sample={ctx.mode === "preview"} />
      <FilterTabs label="Date range" active={key} items={Object.keys(RANGES).map((k) => ({ value: k, label: `Last ${k} days`, href: `/admin/reports?range=${k}` }))} />
      <dl className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[["Gross collections", formatMoney(gross)], ["Refunds", formatMoney(refunds)], ["Net collections", formatMoney(net)], ["Paid orders", String(orders)]].map(([k, v]) => (
          <div key={k} className="rounded-lg border border-line bg-surface p-4 shadow-card"><dt className="text-sm text-muted">{k}</dt><dd className="mt-1 text-xl font-bold text-navy tabular-nums">{v}</dd></div>
        ))}
      </dl>
      <Card className="mb-6">
        <CardHeader><div><CardTitle>Net collections per day</CardTitle><p className="text-xs text-muted">Last {days} days, Accra business days. Source: v_daily_sales.</p></div></CardHeader>
        <CardContent>
          <BarChart title={`Net collections per day, last ${days} days`} valueLabel="Net collections" data={daily.map((d) => ({ key: d.date, label: formatShortDay(d.date), value: Number(d.netPesewas) / 100, display: formatMoney(d.netPesewas) }))} />
        </CardContent>
      </Card>
      <div className="grid gap-6 xl:grid-cols-2">
        <section aria-labelledby="top" className="min-w-0"><h2 id="top" className="mb-3 text-lg font-bold">Best-selling products</h2>
          {top.length ? (
            <TableFrame label="Best-selling products">
              <thead><tr><th scope="col">Product</th><th scope="col" className="text-right">Units</th><th scope="col" className="text-right">Delivered value</th></tr></thead>
              <tbody>{top.map((t) => <tr key={t.id}><td>{t.name}</td><td className="text-right tabular-nums">{t.units}</td><td className="text-right tabular-nums">{formatMoney(t.valuePesewas)}</td></tr>)}</tbody>
            </TableFrame>
          ) : <p className="text-sm text-muted">No delivered orders yet.</p>}
        </section>
        <section aria-labelledby="bycat" className="min-w-0"><h2 id="bycat" className="mb-3 text-lg font-bold">Sales by category</h2>
          {byCategory.length ? (
            <TableFrame label="Sales by category">
              <thead><tr><th scope="col">Category</th><th scope="col" className="text-right">Units</th><th scope="col" className="text-right">Delivered value</th></tr></thead>
              <tbody>{byCategory.map((t) => <tr key={t.id}><td>{t.name}</td><td className="text-right tabular-nums">{t.units}</td><td className="text-right tabular-nums">{formatMoney(t.valuePesewas)}</td></tr>)}</tbody>
            </TableFrame>
          ) : <p className="text-sm text-muted">No delivered orders yet.</p>}
        </section>
      </div>
      <section className="mt-6" aria-labelledby="monthly"><h2 id="monthly" className="mb-3 text-lg font-bold">By month</h2>
        {monthly.length ? (
          <TableFrame label="Monthly collections">
            <thead><tr><th scope="col">Month</th><th scope="col" className="text-right">Gross</th><th scope="col" className="text-right">Refunds</th><th scope="col" className="text-right">Net</th></tr></thead>
            <tbody>{monthly.map((m) => <tr key={m.month}><td>{m.month}</td><td className="text-right tabular-nums">{formatMoney(m.grossPesewas)}</td><td className="text-right tabular-nums">{formatMoney(m.refundsPesewas)}</td><td className="text-right font-semibold tabular-nums">{formatMoney(m.netPesewas)}</td></tr>)}</tbody>
          </TableFrame>
        ) : <p className="text-sm text-muted">No settled payments yet.</p>}
      </section>
    </>
  );
}
