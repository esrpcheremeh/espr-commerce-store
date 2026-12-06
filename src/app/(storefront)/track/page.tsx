import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { getViewer } from "@/server/auth/viewer";

export const metadata: Metadata = { title: "Track an order" };

/** Order tracking is for signed-in customers (guest tracking needs an approved secure design). */
export default async function TrackPage() {
  const viewer = await getViewer();
  if (viewer) redirect("/account/orders");
  return (
    <div className="container-page py-10">
      <h1 className="mb-6 text-2xl font-bold md:text-3xl">Track an order</h1>
      <EmptyState icon={PackageSearch} title="Sign in to track your orders" action={<Button asChild><Link href="/login?next=/account/orders">Sign in</Link></Button>}>
        Your orders, their status and delivery updates are in your account.
      </EmptyState>
    </div>
  );
}
