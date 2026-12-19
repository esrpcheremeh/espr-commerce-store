"use client";
import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { describePlace, type PlaceSuggestion } from "../us-places";

/**
 * Text field with US place suggestions as the customer types. Suggestions come from
 * /api/address/suggest; choosing one calls onPick. Typing freely still works: a suggestion
 * is a shortcut, never required.
 */
export function PlaceCombobox({ id, value, onChange, onPick, context, className, ...input }: {
  id: string; value: string; onChange: (v: string) => void; onPick: (s: PlaceSuggestion) => void;
  /** Narrows suggestions: the chosen state (cities) or city and state (ZIP codes). */
  context?: { state?: string; city?: string };
} & Omit<React.ComponentProps<"input">, "id" | "value" | "onChange" | "role">) {
  const [items, setItems] = useState<PlaceSuggestion[]>([]);
  const [query, setQuery] = useState<string | null>(null);

  // Fetch suggestions for what was typed (debounced; stale answers are dropped).
  useEffect(() => {
    if (query === null) return;
    const q = query.trim();
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      if (!q) { setItems([]); return; }
      const p = new URLSearchParams({ q });
      if (context?.state) p.set("state", context.state);
      if (context?.city) p.set("city", context.city);
      try {
        const res = await fetch(`/api/address/suggest?${p}`, { signal: ctl.signal });
        if (!res.ok) return;
        const { suggestions } = (await res.json()) as { suggestions: PlaceSuggestion[] };
        setItems(suggestions);
      } catch { /* offline or replaced by a newer query */ }
    }, 120);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [query, context?.state, context?.city]);

  return (
    <Combobox
      {...input}
      id={id}
      value={value}
      className={className}
      items={items}
      onChange={(v) => { onChange(v); setQuery(v); }}
      onPick={(s) => { onPick(s); setItems([]); setQuery(null); }}
      itemKey={(s) => `${s.kind}-${s.label}`}
      itemLabel={describePlace}
      renderItem={(s) => (
        <>
          <MapPin aria-hidden className="size-4 shrink-0 text-muted" />
          <span className="min-w-0 truncate">
            {s.kind === "state" ? <><span className="font-semibold">{s.label}</span> <span className="text-muted">· state</span></> : s.label}
          </span>
        </>
      )}
    />
  );
}
