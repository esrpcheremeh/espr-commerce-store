"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, LayoutGrid, Package, Tag, UserRound } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAccount } from "@/features/auth/use-account";

/** Mobile tab bar (hidden from lg and on checkout). Pages reserve space for it via the shell's bottom padding. */
export function StorefrontBottomNav() {
  const { signedIn } = useAccount();
  const path = usePathname();
  const tabs = [
    { href: "/", label: "Home", Icon: House, match: (p: string) => p === "/" },
    { href: "/categories", label: "Categories", Icon: LayoutGrid, match: (p: string) => p.startsWith("/categories") },
    { href: "/deals", label: "Deals", Icon: Tag, match: (p: string) => p.startsWith("/deals") },
    { href: "/track", label: "Orders", Icon: Package, match: (p: string) => p.startsWith("/account/orders") || p.startsWith("/track") },
    { href: signedIn ? "/account/profile" : "/login", label: "Account", Icon: UserRound, match: (p: string) => p.startsWith("/login") || (p.startsWith("/account") && !p.startsWith("/account/orders")) },
  ];
  // Checkout is a focused flow with its own sticky pay bar.
  if (path.startsWith("/checkout")) return null;
  return (
    <nav aria-label="Shortcuts" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-safe shadow-[0_-4px_16px_rgb(8_45_85/0.06)] lg:hidden">
      <ul className="grid grid-cols-5">
        {tabs.map(({ href, label, Icon, match }) => {
          const active = match(path);
          return (
            <li key={label}>
              <Link href={href} aria-current={active ? "page" : undefined} className={cn("flex min-h-14 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium", active ? "text-accent-700" : "text-ink")}>
                <Icon aria-hidden className={cn("size-6", active && "fill-accent/25")} strokeWidth={1.7} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
