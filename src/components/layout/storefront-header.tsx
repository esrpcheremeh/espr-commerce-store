import Link from "next/link";
import { LayoutDashboard, User } from "lucide-react";
import { BrandMark } from "./brand-mark";
import { MainNav } from "./main-nav";
import { MobileMenu } from "./mobile-menu";
import { MobileSearchButton } from "./mobile-search-button";
import { CartLink } from "@/features/cart/components/cart-link";
import { DeliverTo } from "@/features/delivery/components/deliver-to";
import type { Viewer } from "@/server/auth/viewer";

type NavCategory = { name: string; slug: string };

/** Sticky top bar. Phones: menu, centred logo, search and cart. Desktop: logo, main nav, delivery city, account and cart. */
export function StorefrontHeader({ viewer, categories }: { viewer: Viewer | null; categories: NavCategory[] }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/90">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-navy focus:px-3 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <div className="container-page grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-2 lg:flex lg:h-20 lg:gap-6">
        <div className="flex items-center lg:hidden">
          <MobileMenu categories={categories} signedIn={!!viewer} isAdmin={!!viewer?.isAdmin} />
        </div>
        <BrandMark priority className="justify-self-center lg:mr-4" />
        <MainNav categories={categories} />
        <div className="flex items-center justify-end gap-0.5 lg:ml-auto lg:gap-2">
          <DeliverTo variant="compact" className="hidden xl:flex" />
          <span aria-hidden className="mx-1 hidden h-8 w-px bg-line xl:block" />
          {viewer?.isAdmin ? (
            <Link href="/admin" className="hidden h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-navy hover:bg-navy-50 lg:inline-flex">
              <LayoutDashboard aria-hidden className="size-4" /> Admin
            </Link>
          ) : null}
          <Link
            href={viewer ? "/account/orders" : "/login"}
            className="hidden h-12 items-center gap-2 rounded-md px-2 text-navy hover:bg-navy-50 lg:inline-flex"
          >
            <User aria-hidden className="size-7" strokeWidth={1.6} />
            <span className="text-left text-sm leading-tight font-medium">
              {viewer ? <>My<br />Account</> : <>Sign In<br />or Register</>}
            </span>
          </Link>
          <MobileSearchButton />
          <CartLink />
        </div>
      </div>
    </header>
  );
}
