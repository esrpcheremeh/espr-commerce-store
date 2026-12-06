"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronRight, LayoutDashboard, Menu, Package, User } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

type NavCategory = { name: string; slug: string };

export function MobileMenu({ categories, signedIn, isAdmin }: { categories: NavCategory[]; signedIn: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const item = "flex min-h-12 items-center justify-between gap-3 px-4 text-sm font-medium text-navy hover:bg-canvas";
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="inline-flex size-11 items-center justify-center rounded-md text-navy hover:bg-navy-50 lg:hidden" aria-label="Open menu">
        <Menu aria-hidden className="size-5" />
      </SheetTrigger>
      <SheetContent title="Menu" side="left">
        <nav aria-label="Mobile">
          <Link href="/products" onClick={close} className={item}>Shop all products <ChevronRight aria-hidden className="size-4 text-muted" /></Link>
          {categories.length ? <p className="px-4 pt-4 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">Categories</p> : null}
          {categories.map((c) => (
            <Link key={c.slug} href={`/categories/${c.slug}`} onClick={close} className={item}>
              {c.name} <ChevronRight aria-hidden className="size-4 text-muted" />
            </Link>
          ))}
          <div className="mt-4 border-t border-line pt-2">
            <Link href={signedIn ? "/account/orders" : "/login"} onClick={close} className={item}>
              <span className="inline-flex items-center gap-3"><User aria-hidden className="size-4" /> {signedIn ? "My account" : "Sign in or create account"}</span>
            </Link>
            <Link href="/track" onClick={close} className={item}>
              <span className="inline-flex items-center gap-3"><Package aria-hidden className="size-4" /> Track an order</span>
            </Link>
            {isAdmin ? (
              <Link href="/admin" onClick={close} className={item}>
                <span className="inline-flex items-center gap-3"><LayoutDashboard aria-hidden className="size-4" /> Admin workspace</span>
              </Link>
            ) : null}
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
