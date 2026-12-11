import { BrandMark } from "./brand-mark";
import { MainNav } from "./main-nav";
import { MobileMenu } from "./mobile-menu";
import { MobileSearchButton } from "./mobile-search-button";
import { CartLink } from "@/features/cart/components/cart-link";
import { AccountLink } from "./account-link";

type NavCategory = { name: string; slug: string };

/** Sticky top bar. Phones: menu, centred logo, search and cart. Desktop: logo, main nav, delivery city, account and cart. */
export function StorefrontHeader({ categories }: { categories: NavCategory[] }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/90">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-navy focus:px-3 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <div className="container-page grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-2 lg:flex lg:h-20 lg:gap-4 xl:gap-6 2xl:h-24 2xl:gap-8">
        <div className="flex items-center lg:hidden">
          <MobileMenu categories={categories} />
        </div>
        <BrandMark priority className="justify-self-center" />
        <span aria-hidden className="hidden h-10 w-px bg-line lg:block" />
        <MainNav categories={categories} />
        <div className="flex items-center justify-end gap-0.5 lg:ml-auto lg:gap-2 xl:gap-3 2xl:gap-5">
          <span aria-hidden className="hidden h-10 w-px bg-line lg:block" />
          <AccountLink />
          <span aria-hidden className="hidden h-10 w-px bg-line lg:block" />
          <MobileSearchButton />
          <CartLink />
        </div>
      </div>
    </header>
  );
}
