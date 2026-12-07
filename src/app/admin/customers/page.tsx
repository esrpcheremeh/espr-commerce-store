import { Users } from "lucide-react";
import { AdminPageHeader, TableFrame } from "@/components/shared/admin-page";
import { AdminSearch } from "@/components/shared/admin-search";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { formatMoney } from "@/lib/money/format";
import { formatAccraDate } from "@/lib/time/format";
import { listCustomers } from "@/features/customers/server/admin-customers";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Customers" };

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const ctx = await getAdminContext();
  const { rows, total, page, pageCount } = await listCustomers(ctx, { q: sp.q, page: Number(sp.page) || 1 });
  return (
    <>
      <AdminPageHeader title="Customers" description={`${total} account${total === 1 ? "" : "s"}. Contact details are for order fulfilment only.`} sample={ctx.mode === "preview"} />
      <div className="mb-4"><AdminSearch placeholder="Search customers by name" /></div>
      {rows.length === 0 ? (
        <EmptyState icon={Users} title={sp.q ? "No customers match" : "No customers yet"}>{sp.q ? "Try another name." : "Customer accounts appear here when people sign up."}</EmptyState>
      ) : (
        <>
          <TableFrame label="Customers">
            <thead><tr><th scope="col">Name</th><th scope="col">Phone</th><th scope="col">Joined</th><th scope="col" className="text-right">Delivered orders</th><th scope="col" className="text-right">Delivered value</th><th scope="col">Last order</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="font-semibold text-navy">{c.name}</td>
                  <td className="text-muted">{c.phone ?? "—"}</td>
                  <td className="whitespace-nowrap text-muted">{formatAccraDate(c.joined)}</td>
                  <td className="text-right tabular-nums">{c.deliveredOrders}</td>
                  <td className="text-right tabular-nums">{formatMoney(c.deliveredValuePesewas)}</td>
                  <td className="whitespace-nowrap text-muted">{c.lastOrderAt ? formatAccraDate(c.lastOrderAt) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </TableFrame>
          <Pagination page={page} pageCount={pageCount} basePath="/admin/customers" params={{ q: sp.q }} />
        </>
      )}
    </>
  );
}
