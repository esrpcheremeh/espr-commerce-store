import { FolderTree } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminPageHeader, TableFrame } from "@/components/shared/admin-page";
import { EmptyState } from "@/components/shared/empty-state";
import { listAdminCategories } from "@/features/catalog/server/admin-catalog";
import { getAdminContext } from "@/server/auth/viewer";

export const metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  const ctx = await getAdminContext();
  const rows = await listAdminCategories(ctx);
  return (
    <>
      <AdminPageHeader title="Categories" description={`${rows.length} categor${rows.length === 1 ? "y" : "ies"} in the store menu`} />
      {rows.length === 0 ? (
        <EmptyState icon={FolderTree} title="No categories yet">Categories organise the store menu and product listing.</EmptyState>
      ) : (
        <TableFrame label="Categories">
          <thead><tr><th scope="col">Category</th><th scope="col">Status</th><th scope="col" className="text-right">Products</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td><p className="font-semibold text-navy">{c.name}</p><p className="text-xs text-muted">{c.parent ? `In ${c.parent} · ` : ""}/{c.slug}</p></td>
                <td>{c.active ? <Badge tone="success">Visible</Badge> : <Badge>Hidden</Badge>}</td>
                <td className="text-right tabular-nums">{c.products}</td>
              </tr>
            ))}
          </tbody>
        </TableFrame>
      )}
    </>
  );
}
