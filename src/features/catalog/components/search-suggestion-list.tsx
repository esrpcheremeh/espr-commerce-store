"use client";
import { Search } from "lucide-react";
import { formatMoney } from "@/lib/money/format";
import { cn } from "@/lib/cn";
import { categoryTone } from "@/features/marketing/home-art";
import { highlightRanges } from "../search";
import type { SearchSuggestions } from "../search-suggestions";
import { CategoryIcon } from "./category-icon";
import { ProductPhotoImg } from "./product-photo-img";

export type SuggestionOption = { key: string; href: string };

/** Options in keyboard order: products, then categories, then "see all". */
export function suggestionOptions(data: SearchSuggestions, q: string): SuggestionOption[] {
  const all = `/products?q=${encodeURIComponent(q)}`;
  return [
    ...data.items.map((p) => ({ key: `p:${p.slug}`, href: `/products/${p.slug}` })),
    ...data.categories.map((c) => ({ key: `c:${c.slug}`, href: `/products?q=${encodeURIComponent(q)}&category=${encodeURIComponent(c.slug)}` })),
    ...(data.total > 0 ? [{ key: "all", href: all }] : []),
  ];
}

/** Text with the query words in bold. */
export function Highlight({ text, query }: { text: string; query: string }) {
  const ranges = highlightRanges(text, query);
  if (!ranges.length) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  let at = 0;
  ranges.forEach(([a, b], i) => {
    if (a > at) parts.push(text.slice(at, a));
    parts.push(<mark key={i} className="bg-transparent font-extrabold text-navy">{text.slice(a, b)}</mark>);
    at = b;
  });
  if (at < text.length) parts.push(text.slice(at));
  return <>{parts}</>;
}

/**
 * The suggestion panel under a search field (DESIGN_SYSTEM.md "Search"): matching products with
 * photo, highlighted name, category and price; the categories they are in; and "See all N results".
 */
export function SearchSuggestionList({ id, data, query, active, loading, onPick }: {
  id: string; data: SearchSuggestions; query: string; active: number; loading: boolean; onPick: (href: string) => void;
}) {
  const options = suggestionOptions(data, query);
  const index = (key: string) => options.findIndex((o) => o.key === key);
  const row = (key: string) => ({
    id: `${id}-${index(key)}`,
    role: "option" as const,
    "aria-selected": index(key) === active,
    onMouseDown: (e: React.MouseEvent) => { e.preventDefault(); onPick(options[index(key)]!.href); },
  });

  return (
    <ul id={id} role="listbox" aria-label="Search suggestions" className="absolute inset-x-0 top-full z-40 mt-1 max-h-[min(70vh,32rem)] overflow-y-auto rounded-xl border border-line bg-surface py-1.5 text-left shadow-raised">
      {data.items.length === 0 ? (
        <li className="px-4 py-3 text-sm text-muted" role="option" aria-selected={false} aria-disabled>
          {loading ? "Searching…" : <>No products match “{query}”. Try another word, such as TV, cable or charger.</>}
        </li>
      ) : null}
      {data.items.map((p) => (
        <li key={p.slug} {...row(`p:${p.slug}`)} className={cn("flex cursor-pointer items-center gap-3 px-3 py-2", index(`p:${p.slug}`) === active ? "bg-navy-50" : "hover:bg-canvas")}>
          <span className={cn("relative size-11 shrink-0 overflow-hidden rounded-md", categoryTone(p.categorySlug ?? "", 0))}>
            {p.imageUrl ? (
              <ProductPhotoImg src={p.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
            ) : (
              <span className="flex size-full items-center justify-center"><CategoryIcon slug={p.categorySlug ?? ""} className="size-5 text-white" /></span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm text-ink"><Highlight text={p.name} query={query} /></span>
            <span className="block truncate text-xs text-muted">{p.categoryName}</span>
          </span>
          <span className="shrink-0 text-sm font-bold text-navy">{formatMoney(p.pricePesewas)}</span>
        </li>
      ))}
      {data.categories.length ? (
        <li role="presentation" className="mt-1 border-t border-line px-4 pt-2 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">Categories</li>
      ) : null}
      {data.categories.map((c) => (
        <li key={c.slug} {...row(`c:${c.slug}`)} className={cn("flex cursor-pointer items-center gap-2 px-4 py-2 text-sm text-navy", index(`c:${c.slug}`) === active ? "bg-navy-50" : "hover:bg-canvas")}>
          <CategoryIcon slug={c.slug} className="size-4 text-muted" />
          <span>“{query}” in <span className="font-semibold">{c.name}</span></span>
        </li>
      ))}
      {data.total > 0 ? (
        <li {...row("all")} className={cn("mt-1 flex cursor-pointer items-center gap-2 border-t border-line px-4 py-2.5 text-sm font-semibold text-accent", index("all") === active ? "bg-navy-50" : "hover:bg-canvas")}>
          <Search aria-hidden className="size-4" />
          See all {data.total} {data.total === 1 ? "result" : "results"} for “{query}”
        </li>
      ) : null}
    </ul>
  );
}
