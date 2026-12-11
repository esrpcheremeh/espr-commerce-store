"use client";
import Link from "next/link";
import { LayoutDashboard, User } from "lucide-react";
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
        <User aria-hidden className="size-7" strokeWidth={1.6} />
        <span className="text-left text-sm leading-tight font-semibold whitespace-nowrap 2xl:text-base">{signedIn ? <>My<br />Account</> : <>Sign In<br />or Register</>}</span>
      </Link>
    </>
  );
}
