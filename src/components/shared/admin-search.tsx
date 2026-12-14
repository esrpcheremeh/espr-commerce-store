"use client";
import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle, Search } from "lucide-react";

/** Debounced URL search (q param) for admin lists; keeps other filters, resets page. */
export function AdminSearch({ placeholder }: { placeholder: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const current = params.get("q") ?? "";
    if (value.trim() === current) return;
    const t = setTimeout(() => {
      const sp = new URLSearchParams(params.toString());
      if (value.trim()) sp.set("q", value.trim()); else sp.delete("q");
      sp.delete("page");
      startTransition(() => router.replace(`${pathname}${sp.size ? `?${sp}` : ""}`, { scroll: false }));
    }, 300);
    return () => clearTimeout(t);
  }, [value, params, pathname, router]);

  return (
    <div className="relative max-w-md">
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
      <input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => setValue(e.target.value)} className="h-11 w-full rounded-md border border-line-strong bg-surface pr-9 pl-9 text-base md:text-sm" />
      {pending ? <LoaderCircle aria-label="Searching" className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted" /> : null}
    </div>
  );
}
