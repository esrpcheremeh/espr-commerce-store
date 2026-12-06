import { StorefrontShell } from "@/components/layout/storefront-shell";
import { AccountNav } from "./account-nav";
import { requireViewer } from "@/server/auth/viewer";
import { SignOutButton } from "@/features/auth/components/sign-out-button";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const { viewer } = await requireViewer("/account/orders");
  return (
    <StorefrontShell>
      <div className="container-page py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold md:text-3xl">My account</h1>
            <p className="truncate text-sm text-muted">{viewer.email}</p>
          </div>
          <SignOutButton className="border border-line text-navy hover:bg-canvas" />
        </div>
        <AccountNav />
        <div className="mt-6">{children}</div>
      </div>
    </StorefrontShell>
  );
}
