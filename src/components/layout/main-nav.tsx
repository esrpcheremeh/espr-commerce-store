"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { ChevronDown, Headset, House, Layers, Package, ShoppingBag, Tag } from "lucide-react";
import { cn } from "@/lib/cn";

type NavCategory = { name: string; slug: string };

const item = "relative inline-flex h-16 items-center gap-1.5 px-1 text-[0.9375rem] font-semibold whitespace-nowrap text-navy hover:text-accent-700 2xl:h-20 2xl:gap-2 2xl:text-[1.0625rem]";
const activeBar = "after:absolute after:-inset-x-1 after:bottom-3 after:h-[3px] after:rounded-full after:bg-accent 2xl:after:bottom-4";
/** Icons appear from 1280px; below that the labels alone keep the bar on one line. */
const icon = "hidden size-5 shrink-0 xl:block 2xl:size-[1.375rem]";

/** Desktop primary navigation with active state and a categories menu. */
export function MainNav({ categories }: { categories: NavCategory[] }) {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
  const link = (href: string, label: React.ReactNode) => (
    <li>
      <Link href={href} aria-current={isActive(href) ? "page" : undefined} className={cn(item, isActive(href) && cn("text-accent-700", activeBar))}>{label}</Link>
    </li>
  );
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-4 xl:gap-5 2xl:gap-9">
        {link("/", <><House aria-hidden className={icon} strokeWidth={1.8} /> Home</>)}
        {link("/products", <><ShoppingBag aria-hidden className={icon} strokeWidth={1.8} /> Shop</>)}
        <li>
          <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger className={cn(item, isActive("/categories") && cn("text-accent-700", activeBar), "outline-none focus-visible:outline-3")}>
              <Layers aria-hidden className={icon} strokeWidth={1.8} /> Categories <ChevronDown aria-hidden className="size-4" />
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="start" sideOffset={-4} className="z-50 min-w-60 rounded-lg border border-line bg-surface p-1.5 shadow-raised">
                {categories.map((c) => (
                  <DropdownMenu.Item key={c.slug} asChild>
                    <Link href={`/categories/${c.slug}`} className="flex min-h-10 items-center rounded-md px-3 text-sm text-ink outline-none data-[highlighted]:bg-navy-50 data-[highlighted]:text-navy">{c.name}</Link>
                  </DropdownMenu.Item>
                ))}
                <DropdownMenu.Separator className="my-1 h-px bg-line" />
                <DropdownMenu.Item asChild>
                  <Link href="/categories" className="flex min-h-10 items-center rounded-md px-3 text-sm font-semibold text-navy outline-none data-[highlighted]:bg-navy-50">All categories</Link>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </li>
        {link("/deals", <><Tag aria-hidden className={cn(icon, "fill-accent text-accent")} strokeWidth={1.8} /> Deals</>)}
        {link("/track", <><Package aria-hidden className={icon} strokeWidth={1.8} /> Track Order</>)}
        {link("/help", <><Headset aria-hidden className={icon} strokeWidth={1.8} /> Help</>)}
      </ul>
    </nav>
  );
}
