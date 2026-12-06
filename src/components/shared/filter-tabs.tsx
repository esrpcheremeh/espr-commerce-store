import Link from "next/link";
import { cn } from "@/lib/cn";

/** URL-driven segmented filter (deep-linkable; back/forward friendly). */
export function FilterTabs({ items, active, label }: { items: { value: string; label: string; href: string }[]; active: string; label: string }) {
  return (
    <nav aria-label={label} className="-mx-1 mb-4 flex gap-1 overflow-x-auto px-1 pb-1">
      {items.map((it) => (
        <Link key={it.value} href={it.href} aria-current={it.value === active ? "page" : undefined}
          className={cn("inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm font-medium whitespace-nowrap", it.value === active ? "border-navy bg-navy text-white" : "border-line bg-surface text-ink hover:border-navy/40")}>
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
