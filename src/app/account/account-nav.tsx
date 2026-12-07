"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/account/orders", label: "Orders" },
  { href: "/account/addresses", label: "Addresses" },
  { href: "/account/profile", label: "Profile" },
];

export function AccountNav() {
  const path = usePathname();
  return (
    <nav aria-label="Account sections" className="-mx-1 flex gap-1 overflow-x-auto border-b border-line px-1">
      {TABS.map((t) => {
        const active = path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined} className={cn("inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-semibold whitespace-nowrap", active ? "border-accent text-navy" : "border-transparent text-muted hover:text-navy")}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
