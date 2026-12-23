"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { IconClose, IconImage, IconLoading, IconNext, IconSelected } from "@/components/ui/icons";
import { MARKET } from "@/config/market";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money/format";
import { quickSetPrice, quickSetStock, type QuickEditResult } from "../admin-actions";
import type { AdminProductRow } from "../server/admin-catalog";

const STATUS_TONE = { active: "success", draft: "neutral", archived: "warning" } as const;
const STATUS_LABEL = { active: "Active", draft: "Draft", archived: "Archived" } as const;
let keySeq = 0;
const countKey = () => `l${Date.now().toString(36)}${(keySeq++).toString(36)}`;
const toInput = (minor: string) => (Number(minor) / 100).toFixed(2);

/**
 * All products: photo, name, status, price and stock in one compact row. A product without options
 * has its price and stock changed right here (stock as a counted figure, recorded as an inventory
 * movement); a product with options opens the editor.
 */
export function AdminProductsList({ rows }: { rows: AdminProductRow[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line-soft bg-surface shadow-card">
      <div aria-hidden className="hidden grid-cols-[3rem_minmax(0,1fr)_6.5rem_12rem_10rem_2.5rem] gap-x-3 border-b border-line-soft bg-canvas-admin px-4 py-2.5 text-xs font-semibold tracking-wide text-muted uppercase md:grid">
        <span className="col-span-2">Product</span><span>Status</span><span className="text-right">Price</span><span className="text-right">Stock</span><span />
      </div>
      <ul aria-label="Products" className="divide-y divide-line-soft">
        {rows.map((p) => <Row key={p.id} p={p} />)}
      </ul>
    </div>
  );
}

function Row({ p }: { p: AdminProductRow }) {
  const [price, setPrice] = useState(p.single?.pricePesewas ?? p.minPricePesewas);
  const [stock, setStock] = useState(p.single?.stock ?? p.stock);
  const edit = `/admin/products/${p.id}/edit`;
  return (
    <li className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-4 py-2.5 md:grid-cols-[3rem_minmax(0,1fr)_6.5rem_12rem_10rem_2.5rem]">
      <div className="row-span-2 size-12 overflow-hidden rounded-lg border border-line-soft bg-canvas md:row-span-1">
        {/* eslint-disable-next-line @next/next/no-img-element -- stored photo or approved host */}
        {p.image ? <img src={p.image} alt="" className="size-full object-cover" loading="lazy" /> : <IconImage aria-hidden className="m-auto mt-3.5 size-5 text-muted" />}
      </div>
      <div className="min-w-0">
        <Link href={edit} className="block truncate font-semibold text-navy hover:underline">{p.name}</Link>
        <p className="truncate text-xs text-muted">{[p.category, p.brand, p.variants > 1 ? `${p.variants} options` : null].filter(Boolean).join(" · ")}</p>
      </div>
      <Link href={edit} aria-label={`Edit ${p.name}`} className="flex size-10 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-navy md:order-last"><IconNext aria-hidden className="size-4" /></Link>
      <div className="col-start-2 col-end-4 flex items-center justify-between gap-3 md:col-auto md:contents">
        <span><Badge tone={STATUS_TONE[p.status]}>{STATUS_LABEL[p.status]}</Badge></span>
        <div className="md:text-right">
          {p.single ? (
            <QuickCell
              label={`Price of ${p.name}`} display={formatMoney(price)} initial={toInput(price)} inputMode="decimal" prefix={MARKET.currencySymbol}
              save={(text) => quickSetPrice(p.single!.variantId, text)} onSaved={(r) => r.pricePesewas && setPrice(r.pricePesewas)}
            />
          ) : <Link href={edit} className="text-sm tabular-nums hover:underline">from {formatMoney(price)}</Link>}
        </div>
        <div className="md:text-right">
          {p.single ? (
            <QuickCell
              label={`Stock of ${p.name}`} display={`${stock} in stock`} initial={String(stock)} inputMode="numeric" clean={(t) => t.replace(/\D/g, "").slice(0, 5)}
              save={(text) => quickSetStock(p.single!.variantId, Number(text || 0), stock, countKey())} onSaved={(r) => r.stock !== undefined && setStock(r.stock)}
              tone={stock === 0 ? "text-danger" : undefined}
            />
          ) : <Link href={edit} className={cn("text-sm tabular-nums hover:underline", stock === 0 && "text-danger")}>{stock} in stock</Link>}
        </div>
      </div>
    </li>
  );
}

/** A value that turns into a small input on click: Enter or the tick saves, Escape or the cross cancels. */
function QuickCell({ label, display, initial, inputMode, prefix, clean, save, onSaved, tone }: {
  label: string; display: string; initial: string; inputMode: "decimal" | "numeric"; prefix?: string; clean?: (t: string) => string;
  save: (text: string) => Promise<QuickEditResult>; onSaved: (r: QuickEditResult) => void; tone?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(initial);
  const [message, setMessage] = useState<QuickEditResult | null>(null);
  const [busy, start] = useTransition();
  const submit = () => start(async () => {
    if (text.trim() === initial) { setEditing(false); return; }
    const r = await save(text.trim()).catch(() => ({ ok: false, message: "Not saved. Check your connection." }));
    setMessage(r);
    if (r.ok) { onSaved(r); setEditing(false); }
  });

  if (!editing) {
    return (
      <span className="inline-flex flex-col items-end">
        <button type="button" onClick={() => { setText(initial); setMessage(null); setEditing(true); }} aria-label={`${label}: ${display}. Change`}
          className={cn("rounded px-1.5 py-1 text-sm tabular-nums underline decoration-line-strong decoration-dotted underline-offset-4 hover:bg-canvas hover:decoration-navy", tone)}>
          {display}
        </button>
        {message?.ok ? <span role="status" className="text-xs font-medium text-success">{message.message}</span> : null}
      </span>
    );
  }
  return (
    <span className="inline-flex flex-col items-end">
      <span className="inline-flex items-center gap-1">
        <span className="flex h-9 w-28 items-center rounded-md border border-line-strong bg-surface px-2 focus-within:outline-2 focus-within:outline-navy">
          {prefix ? <span aria-hidden className="text-xs text-muted">{prefix}</span> : null}
          <input
            autoFocus aria-label={label} inputMode={inputMode} value={text} disabled={busy}
            onChange={(e) => setText(clean ? clean(e.target.value) : e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } if (e.key === "Escape") setEditing(false); }}
            className="h-full w-full min-w-0 bg-transparent px-1 text-right text-sm tabular-nums outline-none"
          />
        </span>
        <button type="button" onClick={submit} disabled={busy} aria-label="Save" className="flex size-8 items-center justify-center rounded text-success hover:bg-success-50">
          {busy ? <IconLoading aria-hidden className="size-4 animate-spin" /> : <IconSelected aria-hidden className="size-4" strokeWidth={2.5} />}
        </button>
        <button type="button" onClick={() => setEditing(false)} disabled={busy} aria-label="Cancel" className="flex size-8 items-center justify-center rounded text-muted hover:bg-canvas"><IconClose aria-hidden className="size-4" /></button>
      </span>
      {message && !message.ok ? <span role="alert" className="max-w-48 text-right text-xs font-medium text-danger">{message.message}</span> : null}
    </span>
  );
}
