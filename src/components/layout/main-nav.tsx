"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { ChevronDown, Flame } from "lucide-react";
import { cn } from "@/lib/cn";

type NavCategory = { name: string; slug: string };

const item = "relative inline-flex h-16 items-center gap-1 px-1 text-[0.9375rem] font-medium text-ink hover:text-navy xl:text-base";
const activeBar = "after:absolute after:inset-x-0 after:bottom-3 after:h-[3px] after:rounded-full after:bg-orange";

/** Desktop primary navigation with active state and a categories menu. */
export function MainNav({ categories }: { categories: NavCategory[] }) {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
  const link = (href: string, label: React.ReactNode) => (
    <li>
      <Link href={href} aria-current={isActive(href) ? "page" : undefined} className={cn(item, isActive(href) && cn("text-orange-700", activeBar))}>{label}</Link>
    </li>
  );
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-5 xl:gap-8">
        {link("/", "Home")}
        {link("/products", "Shop")}
        <li>
          <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger className={cn(item, isActive("/categories") && cn("text-orange-700", activeBar), "outline-none focus-visible:outline-3")}>
              Categories <ChevronDown aria-hidden className="size-4" />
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
        {link("/deals", <><Flame aria-hidden className="size-4 fill-orange text-orange-600" /> Deals</>)}
        {link("/track", "Track Order")}
        {link("/help", "Help")}
      </ul>
    </nav>
  );
}
