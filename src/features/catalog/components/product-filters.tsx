"use client";
import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Label, NativeSelect } from "@/components/ui/input";

type Option = { value: string; label: string };

/** URL-driven filters: deep-linkable, survive refresh and back/forward, no full reload. */
export function ProductFilters({ categories, showCategory = true }: { categories: Option[]; showCategory?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const update = (key: string, value: string) => {
    const sp = new URLSearchParams(params.toString());
    if (value) sp.set(key, value); else sp.delete(key);
    sp.delete("page");
    startTransition(() => router.replace(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: false }));
  };

  return (
    <div className="flex flex-wrap items-end gap-3" aria-busy={pending}>
      {showCategory ? (
        <div className="w-full min-w-0 sm:w-48">
          <Label htmlFor="filter-category">Category</Label>
          <NativeSelect id="filter-category" value={params.get("category") ?? ""} onChange={(e) => update("category", e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </NativeSelect>
        </div>
      ) : null}
      <div className="min-w-0 flex-1 sm:w-48 sm:flex-none">
        <Label htmlFor="filter-sort">Sort by</Label>
        <NativeSelect id="filter-sort" value={params.get("sort") ?? ""} onChange={(e) => update("sort", e.target.value)}>
          <option value="">{params.get("q") ? "Best match" : "Name"}</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="name">Name</option>
        </NativeSelect>
      </div>
      <label className="flex h-11 cursor-pointer items-center gap-2 text-sm font-medium text-navy">
        <input type="checkbox" className="size-5 accent-navy" checked={params.get("stock") === "in"} onChange={(e) => update("stock", e.target.checked ? "in" : "")} />
        In stock only
      </label>
      {pending ? <Loader2 aria-label="Updating results" className="mb-3 size-4 animate-spin text-muted" /> : null}
    </div>
  );
}
