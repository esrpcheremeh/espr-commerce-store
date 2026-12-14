"use client";
import Link from "next/link";
import { LayoutDashboard, UserRound } from "lucide-react";
import { useAccount } from "@/features/auth/use-account";

/** Desktop header: admin shortcut (admins only) and Sign In / My Account. */
export function AccountLink() {
  const { signedIn, isAdmin } = useAccount();
  return (
    <>
      {isAdmin ? (
        <Link href="/admin" className="hidden h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-navy hover:bg-navy-50 lg:inline-flex">
          <LayoutDashboard aria-hidden className="size-4" /> Admin
        </Link>
      ) : null}
      <Link href={signedIn ? "/account/orders" : "/login"} className="hidden h-12 items-center gap-2 rounded-md px-2 text-navy hover:bg-navy-50 lg:inline-flex">
        <UserRound aria-hidden className="size-6" strokeWidth={1.8} />
        <span className="text-sm font-semibold whitespace-nowrap 2xl:text-base">{signedIn ? "My Account" : "Sign In"}</span>
      </Link>
    </>
  );
}
