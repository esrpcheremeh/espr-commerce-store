"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronRight, CircleHelp, Flame, LayoutDashboard, LayoutGrid, Menu, Package, ShoppingBag, UserRound } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { CategoryIcon } from "@/features/catalog/components/category-icon";
import { useAccount } from "@/features/auth/use-account";

type NavCategory = { name: string; slug: string };

export function MobileMenu({ categories }: { categories: NavCategory[] }) {
  const { signedIn, isAdmin } = useAccount();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const item = "flex min-h-12 items-center justify-between gap-3 px-4 text-sm font-medium text-navy hover:bg-canvas";
  const row = (href: string, icon: React.ReactNode, label: string) => (
    <Link href={href} onClick={close} className={item}>
      <span className="inline-flex items-center gap-3">{icon} {label}</span>
      <ChevronRight aria-hidden className="size-4 text-muted" />
    </Link>
  );
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="inline-flex size-11 items-center justify-center rounded-md text-navy hover:bg-navy-50 lg:hidden" aria-label="Open menu">
        <Menu aria-hidden className="size-6" />
      </SheetTrigger>
      <SheetContent title="Menu" side="left">
        <nav aria-label="Mobile">
          {row("/products", <ShoppingBag aria-hidden className="size-5" />, "Shop all products")}
          {row("/deals", <Flame aria-hidden className="size-5 text-accent-600" />, "Deals")}
          {categories.length ? <p className="px-4 pt-4 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">Categories</p> : null}
          {categories.map((c) => <div key={c.slug}>{row(`/categories/${c.slug}`, <CategoryIcon slug={c.slug} className="size-5" />, c.name)}</div>)}
          {categories.length ? row("/categories", <LayoutGrid aria-hidden className="size-5" />, "All categories") : null}
          <div className="mt-4 border-t border-line pt-2">
            {row(signedIn ? "/account/orders" : "/login", <UserRound aria-hidden className="size-5" />, signedIn ? "My account" : "Sign in or register")}
            {row("/track", <Package aria-hidden className="size-5" />, "My orders and tracking")}
            {row("/help", <CircleHelp aria-hidden className="size-5" />, "Help")}
            {isAdmin ? row("/admin", <LayoutDashboard aria-hidden className="size-5" />, "Admin workspace") : null}
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
