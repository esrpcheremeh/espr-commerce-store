"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ToastProvider } from "@/components/ui/toast";
import { IconCollapse, IconExpand, IconExternal, IconMore, IconNext, IconSidebarCollapse, IconSidebarExpand } from "@/components/ui/icons";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { cn } from "@/lib/cn";
import { ADDITIONAL_TOOLS, ALL_PRODUCTS, adminNavFor, isActive, isAllProducts, type AdminNavItem } from "./admin-nav";
import { AdminAccountMenu } from "./admin-account-menu";
import { AdminAlertsMenu, type AdminAlertItem } from "./admin-alerts-menu";
import { AdminCommand } from "./admin-command";
import { BrandLogo } from "./brand-logo";

export type AdminShellUser = { name: string | null; email: string | null; roleLabel: string; signedIn: boolean; isOwner: boolean };

/**
 * Admin workspace frame (owner 2026-12-23): blue-grey canvas, white sidebar with the seven main modules
 * and "Additional tools", View storefront and Log out at the bottom; a top bar with the account menu;
 * on phones a bottom bar (Dashboard, Products, Orders, Customers, More). `badges` are live counts
 * from the database (for example orders waiting to ship).
 */
export function AdminShell({ children, user, banner, badges = {}, alerts }: { children: React.ReactNode; user: AdminShellUser; banner?: React.ReactNode; badges?: Partial<Record<string, number>>; alerts?: AdminAlertItem[] }) {
  const nav = adminNavFor(user.isOwner);
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const main = nav.filter((n) => n.section === "main");
  const productPages = nav.filter((n) => n.section === "products");
  const inProducts = isActive(path, "/admin/products") || productPages.some((n) => isActive(path, n.href));
  const [productsOpen, setProductsOpen] = useState(true);
  const tools = nav.filter((n) => n.section === "tools");
  const mobile = nav.filter((n) => n.mobile);
  const more = nav.filter((n) => !n.mobile);
  const moreActive = more.some((n) => isActive(path, n.href));

  // Products opens to All Products, Add Product, Categories and Reviews (approved mockup).
  const productsGroup = (item: AdminNavItem) => {
    const Icon = item.icon;
    const open = productsOpen || collapsed;
    const sub = (href: string, label: string, SubIcon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>, active: boolean) => (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} title={collapsed ? label : undefined}
        className={cn("flex min-h-9 items-center gap-2.5 rounded-lg text-sm", collapsed ? "justify-center" : "pr-3 pl-9", active ? "bg-accent-50 font-semibold text-accent" : "text-ink hover:bg-canvas-admin hover:text-navy")}>
        <SubIcon aria-hidden className="size-4 shrink-0" /><span className={cn(collapsed && "sr-only")}>{label}</span>
      </Link>
    );
    return (
      <div key={item.href}>
        {collapsed ? navLink(item) : (
          <button type="button" onClick={() => setProductsOpen((o) => !o)} aria-expanded={open} aria-controls="admin-products-menu"
            className={cn("flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium", inProducts ? "bg-navy text-white shadow-card" : "text-ink hover:bg-canvas-admin hover:text-navy")}>
            <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
            <span className="flex-1 text-left">{item.label}</span>
            {open ? <IconCollapse aria-hidden className="size-4" /> : <IconExpand aria-hidden className="size-4" />}
          </button>
        )}
        {open ? (
          <div id="admin-products-menu" role="group" aria-label="Products" className="mt-0.5 space-y-0.5">
            {sub(ALL_PRODUCTS.href, ALL_PRODUCTS.label, ALL_PRODUCTS.icon, isAllProducts(path))}
            {productPages.map((n) => sub(n.href, n.label, n.icon, isActive(path, n.href)))}
          </div>
        ) : null}
      </div>
    );
  };

  const navLink = (item: AdminNavItem) => {
    const active = isActive(path, item.href);
    const count = badges[item.href] ?? 0;
    const Icon = item.icon;
    return (
      <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} title={collapsed ? item.label : undefined}
        className={cn("relative flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium", active ? "bg-navy text-white shadow-card" : "text-ink hover:bg-canvas-admin hover:text-navy", collapsed && "justify-center px-0")}>
        <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
        <span className={cn("flex-1", collapsed && "sr-only")}>{item.label}</span>
        {count > 0 ? (
          <span className={cn("inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums", active ? "bg-white text-navy" : "bg-accent text-white", collapsed && "absolute top-1 right-1 min-w-4 px-1 text-[0.625rem]")}>
            {count}<span className="sr-only"> waiting</span>
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <ToastProvider>
    <div className="min-h-dvh bg-canvas-admin">
      {banner}
      <div className="flex">
        {/* Desktop sidebar */}
        <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line-soft bg-surface lg:flex", collapsed ? "w-[4.75rem]" : "w-64")} aria-label="Admin">
          <div className={cn("flex h-16 shrink-0 items-center", collapsed ? "justify-center" : "justify-between pr-3 pl-5")}>
            {collapsed ? null : <BrandLogo href="/admin" size="sidebar" />}
            <button type="button" onClick={() => setCollapsed((c) => !c)} className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-canvas-admin hover:text-navy" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}>
              {collapsed ? <IconSidebarExpand className="size-4" /> : <IconSidebarCollapse className="size-4" />}
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 pb-3" aria-label="Admin sections">
            <div className="space-y-0.5">{main.map((n) => (n.href === "/admin/products" ? productsGroup(n) : navLink(n)))}</div>
            <div role="group" aria-label={ADDITIONAL_TOOLS} className="mt-3 space-y-0.5 border-t border-line-soft pt-3">
              {collapsed ? null : <p aria-hidden className="px-3 pb-1 text-xs font-semibold text-muted">{ADDITIONAL_TOOLS}</p>}
              {tools.map(navLink)}
            </div>
          </nav>
          <div className="space-y-1 border-t border-line-soft p-2.5">
            <Link href="/" className={cn("flex min-h-11 items-center gap-3 rounded-lg border border-navy/25 px-3 text-sm font-semibold text-navy hover:bg-canvas-admin", collapsed && "justify-center border-0 px-0")} title={collapsed ? "View storefront" : undefined}>
              <IconExternal aria-hidden className="size-4" /><span className={cn("flex-1", collapsed && "sr-only")}>View storefront</span>
            </Link>
            {user.signedIn ? <SignOutButton className={cn("w-full text-accent hover:bg-accent-50", collapsed && "justify-center px-0 [&>span]:sr-only")} /> : null}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line-soft bg-surface/95 px-4 backdrop-blur md:px-6 lg:h-14 lg:border-0 lg:bg-canvas-admin/90 lg:px-6">
            <span className="lg:hidden"><BrandLogo href="/admin" size="sidebar" /></span>
            <div className="flex min-w-0 flex-1 justify-end sm:justify-start lg:pl-0"><AdminCommand pages={nav.map((n) => ({ label: n.label, href: n.href }))} /></div>
            {alerts ? <AdminAlertsMenu items={alerts} /> : null}
            <AdminAccountMenu name={user.name} email={user.email} roleLabel={user.roleLabel} isOwner={user.isOwner} signedIn={user.signedIn} />
          </header>
          <main id="main" className="min-w-0 flex-1 px-4 pt-4 pb-28 md:px-6 lg:px-6 lg:pt-0 lg:pb-6">{children}</main>
        </div>
      </div>

      {/* Phone bottom navigation */}
      <nav aria-label="Admin sections" className="fixed inset-x-0 bottom-0 z-40 border-t border-line-soft bg-surface pb-safe lg:hidden">
        <ul className="grid grid-cols-5">
          {mobile.map(({ href, label, icon: Icon }) => {
            const active = isActive(path, href);
            const count = badges[href] ?? 0;
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={cn("relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium", active ? "text-navy" : "text-muted")}>
                  <Icon aria-hidden className={cn("size-5", active && "text-accent")} />{label}
                  {count > 0 ? <span className="absolute top-1.5 left-1/2 ml-2 inline-flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[0.625rem] font-bold text-white">{count}<span className="sr-only"> waiting</span></span> : null}
                </Link>
              </li>
            );
          })}
          <li>
            <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
              <SheetTrigger className={cn("flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium", moreActive ? "text-navy" : "text-muted")}>
                <IconMore aria-hidden className={cn("size-5", moreActive && "text-accent")} />More
              </SheetTrigger>
              <SheetContent side="bottom" title="More">
                <ul className="p-2">
                  {more.map(({ href, label, icon: Icon, section }, i) => (
                    <li key={href}>
                      {section !== "main" && more[i - 1]?.section !== section ? <p className="px-3 pt-3 pb-1 text-xs font-semibold text-muted">{section === "products" ? "Products" : ADDITIONAL_TOOLS}</p> : null}
                      <Link href={href} onClick={() => setMoreOpen(false)} aria-current={isActive(path, href) ? "page" : undefined} className="flex min-h-12 items-center gap-3 rounded-md px-3 text-sm font-medium text-ink hover:bg-canvas aria-[current=page]:bg-navy-50 aria-[current=page]:text-navy">
                        <Icon aria-hidden className="size-5 text-navy" /><span className="flex-1">{label}</span><IconNext aria-hidden className="size-4 text-muted" />
                      </Link>
                    </li>
                  ))}
                  <li className="mt-2 border-t border-line-soft pt-2"><Link href="/" onClick={() => setMoreOpen(false)} className="flex min-h-12 items-center gap-3 rounded-md px-3 text-sm font-medium text-ink hover:bg-canvas"><IconExternal aria-hidden className="size-5 text-navy" />View storefront</Link></li>
                  {user.signedIn ? <li><SignOutButton className="w-full px-3 text-accent hover:bg-accent-50 [&_svg]:size-5" /></li> : null}
                </ul>
              </SheetContent>
            </Sheet>
          </li>
        </ul>
      </nav>
    </div>
    </ToastProvider>
  );
}
