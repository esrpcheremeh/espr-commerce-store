"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { IconClose, IconCustomers, IconGrid, IconNext, IconOrders, IconSearch } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { adminSearch } from "@/features/reporting/actions";
import type { SearchHit } from "@/features/reporting/server/admin-search";

type Page = { label: string; href: string };
type Row = { key: string; title: string; detail: string; href: string; group: string; icon: typeof IconSearch };

const ICON = { product: IconGrid, order: IconOrders, customer: IconCustomers } as const;
const GROUP = { product: "Products", order: "Orders", customer: "Customers" } as const;

/**
 * Quick search (Ctrl+K / Cmd+K): admin pages, products (name or SKU), orders (number) and customers.
 * Arrow keys move, Enter opens. Results come from the database through the admin's own session.
 */
export function AdminCommand({ pages }: { pages: Page[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [result, setResult] = useState<{ term: string; hits: SearchHit[]; failed: boolean }>({ term: "", hits: [], failed: false });
  const [active, setActive] = useState(0);
  const [pending, start] = useTransition();
  const seq = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2 && !/^#?\d+$/.test(term)) return;
    const id = ++seq.current;
    const t = setTimeout(() => start(async () => {
      const r = await adminSearch(term);
      if (id === seq.current) { setResult({ term, ...r }); setActive(0); }
    }), 200);
    return () => clearTimeout(t);
  }, [q]);

  const failed = result.term === q.trim() && result.failed;
  const rows = useMemo<Row[]>(() => {
    const hits = result.term === q.trim() ? result.hits : [];
    const term = q.trim().toLowerCase();
    const pageRows = (term ? pages.filter((p) => p.label.toLowerCase().includes(term)) : pages).map((p) => ({ key: `page-${p.href}`, title: p.label, detail: "Page", href: p.href, group: "Go to", icon: IconNext }));
    return [...pageRows, ...hits.map((h) => ({ key: `${h.kind}-${h.id}`, title: h.title, detail: h.detail, href: h.href, group: GROUP[h.kind], icon: ICON[h.kind] }))];
  }, [q, result, pages]);

  const go = (href: string) => { setOpen(false); setQ(""); router.push(href); };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, rows.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === "Enter" && rows[active]) { e.preventDefault(); go(rows[active].href); }
  };
  const term = q.trim();

  return (
    <Dialog.Root open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQ(""); }}>
      <Dialog.Trigger className="flex size-11 shrink-0 items-center justify-center gap-2.5 rounded-lg border border-line-soft bg-surface text-left text-sm text-muted shadow-card hover:border-navy/30 sm:h-11 sm:w-full sm:max-w-md sm:justify-start sm:px-3" aria-label="Search products, orders and customers">
        <IconSearch aria-hidden className="size-4 shrink-0 text-navy" />
        <span className="hidden min-w-0 flex-1 truncate sm:block">Search products, orders, customers…</span>
        <kbd className="hidden rounded-md border border-line-soft bg-canvas-admin px-1.5 py-0.5 font-sans text-xs font-semibold text-navy md:inline">Ctrl K</kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-navy/40" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-x-3 top-[10vh] z-50 mx-auto flex max-h-[75dvh] max-w-xl flex-col overflow-hidden rounded-xl bg-surface shadow-raised outline-none">
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <div className="flex items-center gap-2.5 border-b border-line-soft px-4">
            <IconSearch aria-hidden className="size-5 shrink-0 text-navy" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKeyDown} maxLength={80}
              placeholder="Product, SKU, order number or customer" aria-label="Search" role="combobox" aria-expanded aria-controls="admin-search-results"
              aria-activedescendant={rows[active] ? `sr-${rows[active].key}` : undefined}
              className="min-h-14 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted" />
            <Dialog.Close aria-label="Close search" className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-canvas-admin"><IconClose aria-hidden className="size-5" /></Dialog.Close>
          </div>
          <ul id="admin-search-results" role="listbox" aria-label="Results" className="overflow-y-auto p-2">
            {rows.map((r, i) => (
              <li key={r.key} id={`sr-${r.key}`} role="option" aria-selected={i === active}>
                {i === 0 || rows[i - 1]!.group !== r.group ? <p className="px-2 pt-2 pb-1 text-xs font-semibold tracking-wide text-muted uppercase">{r.group}</p> : null}
                <button type="button" onClick={() => go(r.href)} onMouseMove={() => setActive(i)}
                  className={cn("flex min-h-11 w-full items-center gap-3 rounded-md px-2 text-left", i === active && "bg-canvas-admin")}>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-navy-50 text-navy"><r.icon aria-hidden className="size-4" /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-ink">{r.title}</span><span className="block truncate text-xs text-muted">{r.detail}</span></span>
                </button>
              </li>
            ))}
          </ul>
          <p aria-live="polite" className="border-t border-line-soft px-4 py-2 text-xs text-muted">
            {failed ? "Search is temporarily unavailable. Try again shortly." : pending ? "Searching…" : term && !rows.length ? `No matches for "${term}".` : "Arrow keys to move, Enter to open, Esc to close."}
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
