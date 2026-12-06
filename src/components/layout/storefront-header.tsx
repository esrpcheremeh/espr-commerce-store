import Link from "next/link";
import { LayoutDashboard, User } from "lucide-react";
import { BrandMark } from "./brand-mark";
import { MobileMenu } from "./mobile-menu";
import { CartLink } from "@/features/cart/components/cart-link";
import { SearchBox } from "@/features/catalog/components/search-box";
import { listCategories } from "@/features/catalog/server/repository";
import { getViewer } from "@/server/auth/viewer";

export async function StorefrontHeader() {
  const [viewer, catalog] = await Promise.all([getViewer(), listCategories().catch(() => ({ categories: [] }))]);
  const categories = catalog.categories.map((c) => ({ name: c.name, slug: c.slug }));
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-navy focus:px-3 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <div className="container-page flex h-16 items-center gap-2 md:gap-4">
        <MobileMenu categories={categories} signedIn={!!viewer} isAdmin={!!viewer?.isAdmin} />
        <BrandMark tagline className="shrink-0" />
        <SearchBox className="mx-2 hidden max-w-xl flex-1 md:block lg:mx-6" />
        <nav aria-label="Account" className="ml-auto flex items-center gap-1">
          {viewer?.isAdmin ? (
            <Link href="/admin" className="hidden h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-navy hover:bg-navy-50 lg:inline-flex">
              <LayoutDashboard aria-hidden className="size-4" /> Admin
            </Link>
          ) : null}
          <Link
            href={viewer ? "/account/orders" : "/login"}
            className="inline-flex h-11 items-center gap-2 rounded-md px-2 text-sm font-semibold text-navy hover:bg-navy-50 md:px-3"
            aria-label={viewer ? "My account" : "Sign in"}
          >
            <User aria-hidden className="size-5" />
            <span className="hidden sm:inline">{viewer ? "Account" : "Sign in"}</span>
          </Link>
          <CartLink />
        </nav>
      </div>
      <div className="container-page pb-3 md:hidden">
        <SearchBox />
      </div>
      {categories.length ? (
        <nav aria-label="Categories" className="hidden border-t border-line lg:block">
          <ul className="container-page flex h-11 items-center gap-6 overflow-x-auto text-sm">
            <li><Link href="/products" className="font-semibold text-navy hover:underline">All products</Link></li>
            {categories.map((c) => (
              <li key={c.slug}><Link href={`/categories/${c.slug}`} className="whitespace-nowrap text-ink hover:text-navy hover:underline">{c.name}</Link></li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
