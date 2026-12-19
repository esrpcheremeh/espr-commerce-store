import type { Metadata } from "next";
import { FlaskConical } from "lucide-react";
import { AdminShell } from "@/components/layout/admin-shell";
import { AdminLiveRefresh } from "@/components/layout/admin-live-refresh";
import { getAdminContext } from "@/server/auth/viewer";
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
  const userLabel = ctx.viewer?.email ?? "Preview visitor";
  return (
    <AdminShell userLabel={userLabel} signedIn={!!ctx.viewer} banner={banner} isOwner={ctx.mode === "live" && ctx.viewer.isOwner}>
      {/* Live updates only for staff viewing live data (RLS decides what Realtime sends). */}
      {ctx.mode === "live" ? <AdminLiveRefresh /> : null}
      {children}
    </AdminShell>
  );
}
