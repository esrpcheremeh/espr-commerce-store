"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";

/**
 * Text field with a suggestion list (ARIA combobox): arrow keys move, Enter picks, Escape closes.
 * The caller supplies the items (filtered locally or fetched) and decides what a pick does.
 * Typing freely always works; a suggestion is a shortcut. Used by address search and the product editor.
 */
export function Combobox<T>({ id, value, onChange, items, onPick, itemKey, itemLabel, renderItem, emptyText, className, onBlur, ...input }: {
  id: string;
  value: string;
  onChange: (text: string) => void;
  items: readonly T[];
  onPick: (item: T) => void;
  itemKey: (item: T) => string;
  /** Spoken name of an option. */
  itemLabel: (item: T) => string;
  renderItem?: (item: T, active: boolean) => ReactNode;
  /** Shown while open with no matches (omit to close instead). */
  emptyText?: string;
} & Omit<React.ComponentProps<"input">, "id" | "value" | "onChange" | "role">) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const wrap = useRef<HTMLDivElement>(null);
  const count = items.length;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  function pick(item: T) {
    onPick(item);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && !open) { setOpen(true); return; }
    if (!open || !count) { if (e.key === "Escape") setOpen(false); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (i + 1) % count); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i <= 0 ? count - 1 : i - 1)); }
    else if (e.key === "Enter" && active >= 0 && active < count) { e.preventDefault(); pick(items[active]!); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
  }

  const showEmpty = open && !count && !!emptyText && !!value.trim();
  const expanded = open && count > 0;
  return (
    <div ref={wrap} className="relative">
      <Input
        autoComplete="off"
        {...input}
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
        value={value}
        className={className}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
      />
      {expanded || showEmpty ? (
        <ul id={listId} role="listbox" className="absolute top-full right-0 left-0 z-30 mt-1 max-h-72 min-w-56 overflow-auto rounded-lg border border-line bg-surface py-1 shadow-card">
          {showEmpty ? <li role="presentation" className="px-3 py-2.5 text-sm text-muted">{emptyText}</li> : items.map((item, i) => (
            <li
              key={itemKey(item)}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              aria-label={itemLabel(item)}
              onMouseDown={(e) => { e.preventDefault(); pick(item); }}
              onMouseEnter={() => setActive(i)}
              className={cn("flex min-h-11 cursor-pointer items-center gap-2 px-3 text-sm", i === active ? "bg-canvas text-navy" : "text-ink")}
            >
              {renderItem ? renderItem(item, i === active) : <span className="min-w-0 truncate">{itemLabel(item)}</span>}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Case- and accent-insensitive "contains" filter for local suggestion lists, best matches first. */
export function filterOptions<T>(items: readonly T[], query: string, text: (item: T) => string, limit = 8): T[] {
  const norm = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const q = norm(query.trim());
  if (!q) return items.slice(0, limit);
  const scored: [T, number][] = [];
  for (const item of items) {
    const t = norm(text(item));
    const at = t.indexOf(q);
    if (at < 0) continue;
    scored.push([item, at === 0 ? 0 : /\W/.test(t[at - 1] ?? "") ? 1 : 2]);
  }
  return scored.sort((a, b) => a[1] - b[1]).slice(0, limit).map(([item]) => item);
}
