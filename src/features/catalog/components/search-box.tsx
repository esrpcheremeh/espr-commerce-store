"use client";
import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search } from "lucide-react";
import { cn } from "@/lib/cn";
import { useSearchSuggestions } from "../search-suggestions";
import { SearchSuggestionList, suggestionOptions } from "./search-suggestion-list";

/**
 * The one search field (DESIGN_SYSTEM.md "Search"), used in the header and on the home page.
 * Suggestions appear from the first letter as you type (`useSearchSuggestions`, matching in
 * `search.ts`), with keyboard navigation (ARIA combobox); Enter opens the highlighted suggestion
 * or all results. Navigation is client-side.
 */
/** `detached`: the Search button sits beside the field instead of inside it (home page design). */
export function SearchBox({ defaultValue = "", className, autoFocus, size = "md", withButton = false, detached = false }: { defaultValue?: string; className?: string; autoFocus?: boolean; size?: "md" | "lg"; withButton?: boolean; detached?: boolean }) {
  const inside = withButton && !detached;
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [, startTransition] = useTransition();
  const term = q.trim();
  const { data, loading } = useSearchSuggestions(term);
  const options = suggestionOptions(data, term);

  const go = (href: string) => {
    setOpen(false);
    startTransition(() => router.push(href));
  };

  const showList = open && term.length >= 1;

  return (
    <form
      role="search"
      className={cn("relative w-full", detached && "flex gap-3 xl:gap-4", className)}
      onSubmit={(e) => {
        e.preventDefault();
        const option = active >= 0 ? options[active] : undefined;
        go(option ? option.href : `/products?q=${encodeURIComponent(term)}`);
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
          setActive(-1);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (!showList) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, options.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
          else if (e.key === "Escape") { setOpen(false); }
        }}
      />
      {loading ? <LoaderCircle aria-hidden className={cn("absolute top-1/2 size-4 -translate-y-1/2 animate-spin text-muted", inside ? "right-24 md:right-28" : "right-3")} /> : null}
      {inside ? (
        <button type="submit" className="absolute inset-y-1 right-1 rounded-lg bg-accent px-4 text-base md:px-6 font-semibold text-white hover:bg-accent-600">Search</button>
      ) : null}
      </div>
      {withButton && detached ? (
        <button type="submit" className="h-12 shrink-0 rounded-xl bg-accent px-8 text-base font-semibold text-white shadow-card hover:bg-accent-600 xl:h-14 xl:w-52 xl:text-lg">Search</button>
      ) : null}
      {showList ? (
        <SearchSuggestionList id={listId} data={data} query={term} active={active} loading={loading} onPick={go} />
      ) : null}
    </form>
  );
}
