"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, PanelLeftClose, PanelLeftOpen, Store } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ToastProvider } from "@/components/ui/toast";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { cn } from "@/lib/cn";
import { adminGroups, adminNavFor, isActive } from "./admin-nav";
import { BrandMark } from "./brand-mark";

export function AdminShell({ children, userLabel, signedIn, banner, isOwner = false }: { children: React.ReactNode; userLabel: string; signedIn: boolean; banner?: React.ReactNode; isOwner?: boolean }) {
  const nav = adminNavFor(isOwner);
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const primary = nav.filter((n) => n.primary);
  const secondary = nav.filter((n) => !n.primary);
  const moreActive = secondary.some((n) => isActive(path, n.href));

  return (
    <ToastProvider>
    <div className="min-h-dvh bg-canvas">
      {banner}
      <div className="flex">
        {/* Desktop sidebar */}
        <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface lg:flex", collapsed ? "w-[4.5rem]" : "w-60")} aria-label="Admin">
          <div className={cn("flex h-16 items-center border-b border-line", collapsed ? "justify-center" : "justify-between px-4")}>
            {collapsed ? null : <BrandMark href="/admin" />}
            <button type="button" onClick={() => setCollapsed((c) => !c)} className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-navy" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}>
              {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </button>
          </div>
          <nav className="flex-1 space-y-0.5 overflow-y-auto p-2" aria-label="Admin sections">
            {adminGroups(nav).map(({ group, items }) => (
              <div key={group} role="group" aria-label={items.length > 1 ? group : undefined} className={cn(items.length > 1 && "pt-2")}>
                {items.length > 1 ? (
                  collapsed ? <hr aria-hidden className="mx-2 mb-1 border-line" /> : <p aria-hidden className="px-3 pb-1 text-xs font-semibold text-muted">{group}</p>
                ) : null}
                {items.map(({ href, label, icon: Icon }) => {
                  const active = isActive(path, href);
                  return (
                    <Link key={href} href={href} aria-current={active ? "page" : undefined} title={collapsed ? label : undefined}
                      className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium", active ? "bg-navy text-white" : "text-ink hover:bg-canvas hover:text-navy", collapsed && "justify-center px-0")}>
                      <Icon aria-hidden className="size-4 shrink-0" />
                      <span className={cn(collapsed && "sr-only")}>{label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
          <div className="space-y-1 border-t border-line p-2">
            <Link href="/" className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-ink hover:bg-canvas", collapsed && "justify-center px-0")} title={collapsed ? "View storefront" : undefined}>
              <Store aria-hidden className="size-4" /><span className={cn(collapsed && "sr-only")}>View storefront</span>
            </Link>
            {signedIn ? <SignOutButton className={cn("w-full text-ink hover:bg-canvas", collapsed && "justify-center px-0 [&>span]:sr-only")} /> : null}
            {!collapsed ? <p className="truncate px-3 pt-1 text-xs text-muted" title={userLabel}>{userLabel}</p> : null}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile top bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
            <BrandMark href="/admin" />
            <span className="max-w-[50%] truncate text-xs text-muted">{userLabel}</span>
          </header>
          <main id="main" className="min-w-0 flex-1 px-4 py-6 pb-28 md:px-6 lg:px-8 lg:pb-10">{children}</main>
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <nav aria-label="Admin sections" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-safe lg:hidden">
        <ul className="grid grid-cols-5">
          {primary.map(({ href, label, icon: Icon }) => {
            const active = isActive(path, href);
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium", active ? "text-navy" : "text-muted")}>
                  <Icon aria-hidden className={cn("size-5", active && "text-accent")} />{label}
                </Link>
              </li>
            );
          })}
          <li>
            <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
              <SheetTrigger className={cn("flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium", moreActive ? "text-navy" : "text-muted")}>
                <Ellipsis aria-hidden className={cn("size-5", moreActive && "text-accent")} />More
              </SheetTrigger>
              <SheetContent side="bottom" title="More">
                <ul className="p-2">
                  {secondary.map(({ href, label, icon: Icon }) => (
                    <li key={href}>
                      <Link href={href} onClick={() => setMoreOpen(false)} aria-current={isActive(path, href) ? "page" : undefined} className="flex min-h-12 items-center gap-3 rounded-md px-3 text-sm font-medium text-ink hover:bg-canvas aria-[current=page]:bg-navy-50 aria-[current=page]:text-navy">
                        <Icon aria-hidden className="size-5 text-navy" />{label}
                      </Link>
                    </li>
                  ))}
                  <li><Link href="/" onClick={() => setMoreOpen(false)} className="flex min-h-12 items-center gap-3 rounded-md px-3 text-sm font-medium text-ink hover:bg-canvas"><Store aria-hidden className="size-5 text-navy" />View storefront</Link></li>
                  {signedIn ? <li><SignOutButton className="w-full px-3 text-ink hover:bg-canvas [&_svg]:size-5 [&_svg]:text-navy" /></li> : null}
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
