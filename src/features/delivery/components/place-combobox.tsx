"use client";
import { useEffect, useId, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import { describePlace, type PlaceSuggestion } from "../us-places";

/**
 * Text field with US place suggestions as the customer types (ARIA combobox). Suggestions come
 * from /api/address/suggest; choosing one calls onPick. Typing freely still works: a suggestion
 * is a shortcut, never required.
 */
export function PlaceCombobox({ id, value, onChange, onPick, context, className, ...input }: {
  id: string; value: string; onChange: (v: string) => void; onPick: (s: PlaceSuggestion) => void;
  /** Narrows suggestions: the chosen state (cities) or city and state (ZIP codes). */
  context?: { state?: string; city?: string };
} & Omit<React.ComponentProps<"input">, "id" | "value" | "onChange" | "role">) {
  const listId = useId();
  const [items, setItems] = useState<PlaceSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [query, setQuery] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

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
        setActive(-1);
        setOpen(true);
      } catch { /* offline or replaced by a newer query */ }
    }, 120);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [query, context?.state, context?.city]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  function pick(s: PlaceSuggestion) {
    onPick(s);
    setOpen(false);
    setItems([]);
    setQuery(null);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || !items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (i + 1) % items.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i <= 0 ? items.length - 1 : i - 1)); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(items[active]!); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
  }

  const expanded = open && items.length > 0;
  return (
    <div ref={wrap} className="relative">
      <Input
        {...input}
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
        value={value}
        className={className}
        onChange={(e) => { onChange(e.target.value); setQuery(e.target.value); }}
        onFocus={() => { if (items.length) setOpen(true); }}
        onKeyDown={onKeyDown}
      />
      {expanded ? (
        <ul id={listId} role="listbox" className="absolute top-full right-0 left-0 z-30 mt-1 max-h-72 min-w-56 overflow-auto rounded-lg border border-line bg-surface py-1 shadow-card">
          {items.map((s, i) => (
            <li
              key={`${s.kind}-${s.label}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              aria-label={describePlace(s)}
              onMouseDown={(e) => { e.preventDefault(); pick(s); }}
              onMouseEnter={() => setActive(i)}
              className={cn("flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm", i === active ? "bg-canvas text-navy" : "text-ink")}
            >
              <MapPin aria-hidden className="size-4 shrink-0 text-muted" />
              <span className="min-w-0 truncate">
                {s.kind === "state" ? <><span className="font-semibold">{s.label}</span> <span className="text-muted">· state</span></> : s.label}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
