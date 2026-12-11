import { useEffect, useState } from "react";

export type SuggestionItem = { slug: string; name: string; categoryName: string; categorySlug: string | null; imageUrl: string | null; pricePesewas: string };
export type SearchSuggestions = { items: SuggestionItem[]; categories: { slug: string; name: string }[]; total: number };

const EMPTY: SearchSuggestions = { items: [], categories: [], total: 0 };
const DEBOUNCE_MS = 120;
/** Per-tab cache of recent answers (cleared on reload; suggestions are public catalogue data). */
const cache = new Map<string, SearchSuggestions>();

/**
 * As-you-type suggestions for `term` (from the first letter): debounced, cancels stale requests,
 * and keeps a small per-session cache so backspacing is instant. `ready` is false while the
 * shown suggestions are for an older term.
 */
export function useSearchSuggestions(term: string): { data: SearchSuggestions; loading: boolean; ready: boolean } {
  const q = term.trim();
  const [result, setResult] = useState<{ q: string; data: SearchSuggestions }>({ q: "", data: EMPTY });
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    if (!q || cache.has(q.toLowerCase())) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setPending(q);
      try {
        const res = await fetch(`/api/catalog/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as SearchSuggestions;
        if (cache.size > 100) cache.clear();
        cache.set(q.toLowerCase(), data);
        setResult({ q, data });
      } catch (e) {
        if ((e as Error).name !== "AbortError") setResult({ q, data: EMPTY });
      } finally {
        if (!ctrl.signal.aborted) setPending(null);
      }
    }, DEBOUNCE_MS);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [q]);

  if (!q) return { data: EMPTY, loading: false, ready: true };
  const cached = cache.get(q.toLowerCase());
  if (cached) return { data: cached, loading: false, ready: true };
  return { data: result.data, loading: pending === q || result.q !== q, ready: result.q === q };
}
