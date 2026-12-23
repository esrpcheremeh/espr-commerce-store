import type { Metadata } from "next";
import { FlaskConical } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { AdminLiveRefresh } from "@/components/layout/admin-live-refresh";
import { getAdminContext } from "@/server/auth/viewer";
import { getAttention, getViewerName } from "@/features/reporting/server/dashboard";
import { SITE } from "@/config/site";

export const metadata: Metadata = { title: { default: "Admin", template: `%s | ${SITE.shortName} Admin` } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAdminContext();
  const banner = ctx.mode === "preview" ? (
    <div role="note" className="border-b border-accent/40 bg-accent-50 px-4 py-2 text-xs text-navy md:text-sm">
      <p className="flex items-start gap-2 md:items-center">
        <FlaskConical aria-hidden className="mt-0.5 size-4 shrink-0 md:mt-0" />
        <span>
          <strong>Preview.</strong> Nothing can be changed here.
          {ctx.viewer ? " Your account does not have an admin role." : " Sign in with an admin account to manage your store."}
        </span>
      </p>
    </div>
  ) : null;
  const [name, attention] = await Promise.all([getViewerName(ctx), getAttention(ctx).catch(() => null)]);
  const isOwner = ctx.mode === "live" && ctx.viewer.isOwner;
  const user = { name, email: ctx.viewer?.email ?? null, roleLabel: ctx.mode === "preview" ? "Preview" : isOwner ? "Super admin" : "Admin", signedIn: !!ctx.viewer, isOwner };
  // Orders badge: paid orders waiting to be shipped (live from the database; refreshed with every change).
  const badges = attention ? { "/admin/orders": attention.toShip } : {};
  const alerts = attention ? [
    { id: "ship", count: attention.toShip, label: `Paid order${attention.toShip === 1 ? "" : "s"} waiting to ship`, href: "/admin/orders?status=confirmed" },
    { id: "pay", count: attention.awaitingPayment, label: `Order${attention.awaitingPayment === 1 ? "" : "s"} awaiting payment`, href: "/admin/orders?status=pending" },
    { id: "stock", count: attention.lowStock, label: `Item${attention.lowStock === 1 ? "" : "s"} at or below the reorder level`, href: "/admin/inventory?filter=low" },
  ] : undefined;
  return (
    <AdminShell user={user} banner={banner} badges={badges} alerts={alerts}>
      {/* Live updates only for staff viewing live data (RLS decides what Realtime sends). */}
      {ctx.mode === "live" ? <AdminLiveRefresh /> : null}
      {children}
    </AdminShell>
  );
}
