"use client";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { formatMoney } from "@/lib/money/format";
import { cn } from "@/lib/cn";

type Suggestion = { slug: string; name: string; categoryName: string; pricePesewas: string };

/**
 * Smart search: debounced, cancellable server suggestions (name, brand, category, SKU), keyboard
 * navigation (ARIA combobox) and Enter to see all results. Navigation is client-side.
 */
/** `detached`: the Search button sits beside the field instead of inside it (home page design). */
export function SearchBox({ defaultValue = "", className, autoFocus, size = "md", withButton = false, detached = false }: { defaultValue?: string; className?: string; autoFocus?: boolean; size?: "md" | "lg"; withButton?: boolean; detached?: boolean }) {
  const inside = withButton && !detached;
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState(defaultValue);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [, startTransition] = useTransition();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      abortRef.current?.abort();
      return;
    }
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      try {
        const res = await fetch(`/api/catalog/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { items: Suggestion[] };
        setItems(data.items);
        setActive(-1);
        setOpen(true);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setItems([]);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [q]);

  const go = (href: string) => {
    setOpen(false);
    startTransition(() => router.push(href));
  };

  const showList = open && q.trim().length >= 2;

  return (
    <form
      role="search"
      className={cn("relative w-full", detached && "flex gap-3 xl:gap-4", className)}
      onSubmit={(e) => {
        e.preventDefault();
        const item = active >= 0 ? items[active] : undefined;
        go(item ? `/products/${item.slug}` : `/products?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <label htmlFor={`${listId}-input`} className="sr-only">Search products</label>
      <div className="relative min-w-0 flex-1">
      <Search aria-hidden className={cn("pointer-events-none absolute top-1/2 -translate-y-1/2 text-navy", size === "lg" ? "left-4 size-5" : "left-3 size-4 text-muted")} />
      <input
        id={`${listId}-input`}
        type="search"
        value={q}
        autoFocus={autoFocus}
        autoComplete="off"
        enterKeyHint="search"
        placeholder={withButton ? "Search for products, brands and more…" : "Search products, brands…"}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        className={cn(
          "w-full border border-line bg-surface text-base text-ink placeholder:text-muted md:text-sm",
          size === "lg" ? cn("rounded-xl pl-12 shadow-card", detached ? "h-12 xl:h-14 md:text-base xl:text-lg" : "h-12") : "h-11 rounded-md pl-9",
          inside ? "pr-24 md:pr-28 md:text-base" : "pr-10",
        )}
        onChange={(e) => {
          setQ(e.target.value);
          if (e.target.value.trim().length < 2) setItems([]);
        }}
        onFocus={() => items.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (!showList) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
          else if (e.key === "Escape") { setOpen(false); }
        }}
      />
      {loading ? <Loader2 aria-hidden className={cn("absolute top-1/2 size-4 -translate-y-1/2 animate-spin text-muted", inside ? "right-24 md:right-28" : "right-3")} /> : null}
      {inside ? (
        <button type="submit" className="absolute inset-y-1 right-1 rounded-lg bg-accent px-4 text-base md:px-6 font-semibold text-white hover:bg-accent-600">Search</button>
      ) : null}
      </div>
      {withButton && detached ? (
        <button type="submit" className="h-12 shrink-0 rounded-xl bg-accent px-8 text-base font-semibold text-white shadow-card hover:bg-accent-600 xl:h-14 xl:w-52 xl:text-lg">Search</button>
      ) : null}
      {showList ? (
        <ul id={listId} role="listbox" aria-label="Product suggestions" className="absolute inset-x-0 top-full z-40 mt-1 max-h-80 overflow-y-auto rounded-md border border-line bg-surface py-1 shadow-raised">
          {items.length === 0 && !loading ? (
            <li className="px-3 py-2.5 text-sm text-muted" role="option" aria-selected={false} aria-disabled>No matching products</li>
          ) : (
            items.map((item, i) => (
              <li
                key={item.slug}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className={cn("flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-sm", i === active ? "bg-navy-50" : "hover:bg-canvas")}
                onMouseDown={(e) => { e.preventDefault(); go(`/products/${item.slug}`); }}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-navy">{item.name}</span>
                  <span className="block truncate text-xs text-muted">{item.categoryName}</span>
                </span>
                <span className="shrink-0 font-semibold text-ink">{formatMoney(item.pricePesewas)}</span>
              </li>
            ))
          )}
          {items.length > 0 ? (
            <li role="option" aria-selected={false} className="border-t border-line px-3 py-2.5 text-sm font-semibold text-navy hover:bg-canvas" onMouseDown={(e) => { e.preventDefault(); go(`/products?q=${encodeURIComponent(q.trim())}`); }}>
              See all results for “{q.trim()}”
            </li>
          ) : null}
        </ul>
      ) : null}
    </form>
  );
}
