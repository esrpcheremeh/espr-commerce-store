"use client";
import { useOptimistic, useState, useTransition, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, List, LoaderCircle, SlidersHorizontal, X } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { NativeSelect } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money/format";
import { Stars } from "@/features/reviews/components/stars";
import type { ListingFacets } from "../query";
import { LISTING_SORTS } from "../listing-params";

/**
 * Reads and updates the listing URL. Every change resets to page 1 and keeps the scroll position.
 * Controls show the new choice at once (optimistic) while the results load.
 */
function useListingUrl() {
  const router = useRouter();
  const pathname = usePathname();
  const current = useSearchParams();
  const [params, showNext] = useOptimistic<URLSearchParams | typeof current, URLSearchParams>(current, (_now, next) => next);
  const [pending, startTransition] = useTransition();
  const next = (updates: Record<string, string | null>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(updates)) if (v) sp.set(k, v); else sp.delete(k);
    sp.delete("page");
    return sp;
  };
  const href = (updates: Record<string, string | null>, path = pathname) => {
    const sp = next(updates);
    return `${path}${sp.size ? `?${sp}` : ""}`;
  };
  const set = (updates: Record<string, string | null>) => {
    const sp = next(updates);
    startTransition(() => {
      showNext(sp);
      router.replace(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: false });
    });
  };
  return { params, pending, href, set };
}

const FILTER_KEYS = ["category", "brand", "min", "max", "rating", "stock", "deals"] as const;

/* ---------- Sidebar ---------- */

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-line px-4 py-4 last:border-b-0">
      <legend className="float-left mb-2.5 w-full text-sm font-bold text-navy">{title}</legend>
      <div className="clear-left space-y-1">{children}</div>
    </fieldset>
  );
}

function Count({ n }: { n: number }) {
  return <span className="ml-auto pl-2 text-xs text-muted tabular-nums">{n}</span>;
}

function CheckRow({ label, count, checked, onChange, children }: { label: string; count: number; checked: boolean; onChange: (v: boolean) => void; children?: ReactNode }) {
  const disabled = count === 0 && !checked;
  return (
    <label className={cn("flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-1 text-sm hover:bg-canvas", disabled && "cursor-not-allowed opacity-50")}>
      <input type="checkbox" className="size-4.5 shrink-0 accent-navy" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      {children ?? <span className="min-w-0 text-ink">{label}</span>}
      <Count n={count} />
    </label>
  );
}

/** A whole-unit amount from the URL, formatted for the market ("$50"). */
const money = (whole: string) => formatMoney(BigInt(whole) * 100n).replace(/\.00$/, "");

/** Whole units for the price inputs (cents are not typed). */
const units = (minor: bigint, up = false) => String(up ? (minor + 99n) / 100n : minor / 100n);

function PriceRange({ facets }: { facets: ListingFacets }) {
  const { params, set } = useListingUrl();
  const [min, setMin] = useState(params.get("min") ?? "");
  const [max, setMax] = useState(params.get("max") ?? "");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = (v: string) => (/^\d{1,7}$/.test(v.trim()) ? v.trim() : null);
    set({ min: clean(min), max: clean(max) });
  };
  const input = "h-10 w-full min-w-0 rounded-md border border-line-strong bg-surface px-2.5 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-accent";
  return (
    <form onSubmit={submit} className="space-y-2" aria-label="Price range">
      <div className="flex items-center gap-2">
        <label className="min-w-0 flex-1"><span className="sr-only">Minimum price</span>
          <input inputMode="numeric" pattern="[0-9]*" placeholder={facets.price ? `Min ${units(facets.price.min)}` : "Min"} value={min} onChange={(e) => setMin(e.target.value)} className={input} />
        </label>
        <span aria-hidden className="text-muted">–</span>
        <label className="min-w-0 flex-1"><span className="sr-only">Maximum price</span>
          <input inputMode="numeric" pattern="[0-9]*" placeholder={facets.price ? `Max ${units(facets.price.max, true)}` : "Max"} value={max} onChange={(e) => setMax(e.target.value)} className={input} />
        </label>
      </div>
      <button type="submit" className="h-9 w-full rounded-md border border-navy text-sm font-semibold text-navy hover:bg-navy-50">Apply price</button>
      {facets.price ? <p className="text-xs text-muted">Prices from {formatMoney(facets.price.min)} to {formatMoney(facets.price.max)}</p> : null}
    </form>
  );
}

/**
 * Filter sidebar (DESIGN_SYSTEM.md "Product listing"): category, price, brand, customer rating,
 * availability and offers, each option with its live count. Shown beside the results from 1024px
 * and in a drawer on smaller screens. Groups with nothing to choose are left out.
 */
export function ListingSidebar({ facets, basePath, fixedCategory }: { facets: ListingFacets; basePath: string; fixedCategory?: string }) {
  const { params, href, set } = useListingUrl();
  const active = fixedCategory ?? params.get("category") ?? "";
  const brands = (params.get("brand") ?? "").split(",").filter(Boolean);
  const rating = params.get("rating") ?? "";
  const catHref = (slug: string | null) => (fixedCategory || basePath !== "/products" ? href({ category: null }, slug ? `/categories/${slug}` : "/products") : href({ category: slug }));
  const toggleBrand = (b: string, on: boolean) => set({ brand: (on ? [...brands, b] : brands.filter((x) => x !== b)).join(",") || null });
  const catLink = "flex min-h-9 items-center gap-2 rounded-md px-2 text-sm hover:bg-canvas";

  return (
    <div>
      {facets.categories.length ? (
        <Group title="Category">
          <ul>
            <li><Link href={catHref(null)} scroll={false} className={cn(catLink, !active ? "bg-navy-50 font-semibold text-navy" : "text-ink")} aria-current={!active ? "page" : undefined}>All categories</Link></li>
            {facets.categories.map((c) => (
              <li key={c.value}>
                <Link href={catHref(c.value)} scroll={false} className={cn(catLink, active === c.value ? "bg-navy-50 font-semibold text-navy" : "text-ink")} aria-current={active === c.value ? "page" : undefined}>
                  <span className="min-w-0">{c.label}</span><Count n={c.count} />
                </Link>
              </li>
            ))}
          </ul>
        </Group>
      ) : null}

      <Group title="Price"><PriceRange key={`${params.get("min")}-${params.get("max")}`} facets={facets} /></Group>

      {facets.brands.length > 1 || brands.length ? (
        <Group title="Brand">
          {facets.brands.map((b) => <CheckRow key={b.value} label={b.label} count={b.count} checked={brands.includes(b.value)} onChange={(on) => toggleBrand(b.value, on)} />)}
        </Group>
      ) : null}

      {facets.anyRated ? (
        <Group title="Customer rating">
          {facets.ratings.map((r) => {
            const on = rating === String(r.stars);
            return (
              <CheckRow key={r.stars} label={`${r.stars} stars & up`} count={r.count} checked={on} onChange={(v) => set({ rating: v ? String(r.stars) : null })}>
                <span className="flex min-w-0 items-center gap-1.5 text-ink"><Stars average={r.stars} className="text-sm" /><span>&amp; up</span><span className="sr-only">{r.stars} stars and up</span></span>
              </CheckRow>
            );
          })}
        </Group>
      ) : null}

      <Group title="Availability">
        <CheckRow label="In stock" count={facets.inStock} checked={params.get("stock") === "in"} onChange={(v) => set({ stock: v ? "in" : null })} />
      </Group>

      {facets.deals || params.get("deals") ? (
        <Group title="Offers">
          <CheckRow label="On sale" count={facets.deals} checked={params.get("deals") === "1"} onChange={(v) => set({ deals: v ? "1" : null })} />
        </Group>
      ) : null}
    </div>
  );
}

/* ---------- Toolbar ---------- */

function ActiveFilters({ facets, fixedCategory }: { facets: ListingFacets; fixedCategory?: string }) {
  const { params, set } = useListingUrl();
  const chips: { key: string; label: string; clear: Record<string, string | null> }[] = [];
  const cat = params.get("category");
  if (cat && !fixedCategory) chips.push({ key: "category", label: facets.categories.find((c) => c.value === cat)?.label ?? cat, clear: { category: null } });
  const brands = (params.get("brand") ?? "").split(",").filter(Boolean);
  for (const b of brands) chips.push({ key: `brand-${b}`, label: b, clear: { brand: brands.filter((x) => x !== b).join(",") || null } });
  const min = params.get("min"), max = params.get("max");
  if (min || max) chips.push({ key: "price", label: min && max ? `${money(min)}–${money(max)}` : min ? `From ${money(min)}` : `Up to ${money(max ?? "0")}`, clear: { min: null, max: null } });
  if (params.get("rating")) chips.push({ key: "rating", label: `${params.get("rating")}★ & up`, clear: { rating: null } });
  if (params.get("stock") === "in") chips.push({ key: "stock", label: "In stock", clear: { stock: null } });
  if (params.get("deals") === "1") chips.push({ key: "deals", label: "On sale", clear: { deals: null } });
  if (!chips.length) return null;
  return (
    <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <li key={c.key}>
          <button type="button" onClick={() => set(c.clear)} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface pr-2 pl-3 text-xs font-medium text-navy hover:bg-canvas" aria-label={`Remove filter ${c.label}`}>
            {c.label}<X aria-hidden className="size-3.5" />
          </button>
        </li>
      ))}
      <li><button type="button" onClick={() => set(Object.fromEntries(FILTER_KEYS.filter((k) => k !== "category" || !fixedCategory).map((k) => [k, null])))} className="h-8 px-2 text-xs font-semibold text-accent-700 underline-offset-2 hover:underline">Clear all</button></li>
    </ul>
  );
}

/**
 * Results bar above the products: "Showing 1–12 of 29 products", sort, grid/list toggle and, below
 * 1024px, the Filters button that opens the sidebar in a drawer. Active filters show as removable chips.
 */
export function ListingToolbar({ total, from, to, facets, basePath, fixedCategory, filterCount }: { total: number; from: number; to: number; facets: ListingFacets; basePath: string; fixedCategory?: string; filterCount: number }) {
  const { params, pending, set } = useListingUrl();
  const [open, setOpen] = useState(false);
  const view = params.get("view") === "list" ? "list" : "grid";
  const toggle = "inline-flex size-10 items-center justify-center text-muted hover:text-navy aria-pressed:bg-navy aria-pressed:text-white";

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 md:px-4">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="inline-flex h-10 items-center gap-2 rounded-md border border-line px-3 text-sm font-semibold text-navy hover:bg-canvas lg:hidden">
            <SlidersHorizontal aria-hidden className="size-4" />Filters{filterCount ? <span className="rounded-full bg-navy px-1.5 text-xs text-white">{filterCount}</span> : null}
          </SheetTrigger>
          <SheetContent title="Filters" side="left">
            <ListingSidebar facets={facets} basePath={basePath} fixedCategory={fixedCategory} />
            <div className="sticky bottom-0 border-t border-line bg-surface p-4">
              <button type="button" onClick={() => setOpen(false)} className="h-11 w-full rounded-md bg-accent text-sm font-semibold text-white hover:bg-accent-600">
                Show {total} product{total === 1 ? "" : "s"}
              </button>
            </div>
          </SheetContent>
        </Sheet>

        <p className="mr-auto text-sm text-muted" aria-live="polite">
          {total ? <>Showing <span className="font-semibold text-ink">{from}–{to}</span> of <span className="font-semibold text-ink">{total}</span> product{total === 1 ? "" : "s"}</> : "0 products"}
          {pending ? <LoaderCircle aria-label="Updating results" className="ml-2 inline size-4 animate-spin" /> : null}
        </p>

        <label className="flex items-center gap-2 text-sm font-medium text-navy">
          <span className="max-sm:sr-only">Sort by</span>
          <NativeSelect value={params.get("sort") ?? ""} onChange={(e) => set({ sort: e.target.value || null })} className="h-10 w-auto min-w-0 pr-8" aria-label="Sort by">
            <option value="">{params.get("q") ? "Best match" : "Name (A–Z)"}</option>
            {LISTING_SORTS.filter((s) => params.get("q") || s.value !== "name").map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </NativeSelect>
        </label>

        <div role="group" aria-label="View" className="flex overflow-hidden rounded-md border border-line">
          <button type="button" className={toggle} aria-pressed={view === "grid"} onClick={() => set({ view: null })} aria-label="Grid view" title="Grid view"><LayoutGrid aria-hidden className="size-4.5" /></button>
          <button type="button" className={cn(toggle, "border-l border-line")} aria-pressed={view === "list"} onClick={() => set({ view: "list" })} aria-label="List view" title="List view"><List aria-hidden className="size-4.5" /></button>
        </div>
      </div>
      <ActiveFilters facets={facets} fixedCategory={fixedCategory} />
    </div>
  );
}
