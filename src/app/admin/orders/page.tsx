import Link from "next/link";
import { ChevronRight, ShoppingCart } from "lucide-react";
import { AdminPageHeader, TableFrame } from "@/components/shared/admin-page";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterTabs } from "@/components/shared/filter-tabs";
import { Pagination } from "@/components/shared/pagination";
import { formatMoney } from "@/lib/money/format";
import { formatAccraDate } from "@/lib/time/format";
import { OrderStatusBadge } from "@/features/orders/components/order-status-badge";
import { listAdminOrders } from "@/features/orders/server/admin-orders";
import { ADMIN_STATUS_LABEL, ORDER_STATUSES } from "@/features/orders/status";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Orders" };

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const sp = await searchParams;
  const ctx = await getAdminContext();
  const { rows, total, page, pageCount } = await listAdminOrders(ctx, { status: sp.status, page: Number(sp.page) || 1 });
  const active = (ORDER_STATUSES as readonly string[]).includes(sp.status ?? "") ? sp.status! : "all";
  return (
    <>
      <AdminPageHeader title="Orders" description={`${total} order${total === 1 ? "" : "s"}${active !== "all" ? ` · ${ADMIN_STATUS_LABEL[active as keyof typeof ADMIN_STATUS_LABEL]}` : ""}`} sample={ctx.mode === "preview"} />
      <FilterTabs label="Filter orders by status" active={active} items={[{ value: "all", label: "All", href: "/admin/orders" }, ...ORDER_STATUSES.map((s) => ({ value: s, label: ADMIN_STATUS_LABEL[s], href: `/admin/orders?status=${s}` }))]} />
      {rows.length === 0 ? (
        <EmptyState icon={ShoppingCart} title={active === "all" ? "No orders yet" : "No orders with this status"}>
          {active === "all" ? "Orders appear here as soon as customers check out. Online checkout opens once payments are switched on." : "Choose another status to see more orders."}
        </EmptyState>
      ) : (
        <>
          <ul className="space-y-2 md:hidden">
            {rows.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-navy">#{o.orderNumber} · {o.customer}</p>
                    <p className="truncate text-xs text-muted">{o.place || "—"} · {formatAccraDate(o.createdAt)}</p>
                    <div className="mt-2 flex items-center gap-3"><OrderStatusBadge status={o.status} audience="admin" /><span className="font-bold tabular-nums">{formatMoney(o.totalPesewas)}</span></div>
                  </div>
                  <ChevronRight aria-hidden className="size-4 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <TableFrame label="Orders">
              <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Delivery to</th><th scope="col">Date</th><th scope="col">Status</th><th scope="col" className="text-right">Total</th></tr></thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} className="hover:bg-canvas">
                    <td><Link href={`/admin/orders/${o.id}`} className="font-semibold text-navy hover:underline">#{o.orderNumber}</Link></td>
                    <td>{o.customer}</td>
                    <td className="text-muted">{o.place || "—"}</td>
                    <td className="whitespace-nowrap text-muted">{formatAccraDate(o.createdAt, true)}</td>
                    <td><OrderStatusBadge status={o.status} audience="admin" /></td>
                    <td className="text-right font-semibold tabular-nums">{formatMoney(o.totalPesewas)}</td>
                  </tr>
                ))}
              </tbody>
            </TableFrame>
          </div>
          <Pagination page={page} pageCount={pageCount} basePath="/admin/orders" params={{ status: sp.status }} />
        </>
      )}
    </>
  );
}
