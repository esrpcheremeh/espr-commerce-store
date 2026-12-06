import { FolderTree } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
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
      <AdminPageHeader title="Categories" description="How products are grouped in the store menu." sample={ctx.mode === "preview"} />
      <Notice className="mb-4">Adding, renaming and reordering categories is enabled together with product saving. This list is read-only for now.</Notice>
      {rows.length === 0 ? (
        <EmptyState icon={FolderTree} title="No categories yet">Categories organise the store menu and product listing.</EmptyState>
      ) : (
        <TableFrame label="Categories">
          <thead><tr><th scope="col">Name</th><th scope="col">Slug</th><th scope="col">Parent</th><th scope="col">Status</th><th scope="col" className="text-right">Products</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="font-semibold text-navy">{c.name}</td>
                <td className="text-muted">/{c.slug}</td>
                <td className="text-muted">{c.parent ?? "—"}</td>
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
