"use client";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { IconClose, IconDownload, IconExternal, IconImage, IconLink, IconLoading, IconMediaLibrary, IconSearch, IconSelected, IconSuccess } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { addLibraryPhoto, importFromLink, importProductPhotos, listMediaLibrary, type ImportResult, type LibraryPhoto } from "../import-actions";
import { UploadPanel, type AdminPhoto, type PhotoManager } from "./product-photos";

type Tab = "url" | "upload" | "library";
const TABS: { id: Tab; label: string; icon: typeof IconLink }[] = [
  { id: "url", label: "From URL", icon: IconLink },
  { id: "upload", label: "Upload Images", icon: IconImage },
  { id: "library", label: "Media Library", icon: IconMediaLibrary },
];
type Imported = Extract<ImportResult, { ok: true }>;

/**
 * Step 1 media: import from any link (a product page or a direct image), upload from this device, or
 * reuse a picture already in the store's storage. Imported details fill the form for review; imported
 * pictures are copied into our storage only after the admin confirms the store may use them.
 */
export function MediaTabs({ productId, live, photos, setPhotos, manager, onImported, onUndo, canUndo }: {
  productId?: string; live: boolean; photos: AdminPhoto[]; setPhotos: (fn: (p: AdminPhoto[]) => AdminPhoto[]) => void; manager: PhotoManager;
  onImported: (r: Imported) => void; onUndo: () => void; canUndo: boolean;
}) {
  const base = useId();
  const [tab, setTab] = useState<Tab>("url");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i + TABS.length - 1) % TABS.length : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : -1;
    if (n < 0) return;
    e.preventDefault();
    setTab(TABS[n]!.id);
    tabRefs.current[n]?.focus();
  };

  return (
    <div className="rounded-xl border border-line-soft bg-canvas-admin/60">
      <div role="tablist" aria-label="Add product details and images" className="flex overflow-x-auto border-b border-line-soft px-2 [scrollbar-width:none]">
        {TABS.map((t, i) => (
          <button key={t.id} ref={(el) => { tabRefs.current[i] = el; }} type="button" role="tab" id={`${base}-${t.id}-tab`} aria-controls={`${base}-${t.id}`} aria-selected={tab === t.id} tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)} onKeyDown={(e) => onKey(e, i)}
            className={cn("-mb-px flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-semibold md:px-4", tab === t.id ? "border-accent text-accent" : "border-transparent text-muted hover:text-navy")}>
            <t.icon aria-hidden className="size-4" />{t.label}
          </button>
        ))}
      </div>
      <div className="p-3">
        <div role="tabpanel" id={`${base}-url`} aria-labelledby={`${base}-url-tab`} hidden={tab !== "url"}>
          <UrlImport productId={productId} live={live} setPhotos={setPhotos} onImported={onImported} onUndo={onUndo} canUndo={canUndo} />
        </div>
        <div role="tabpanel" id={`${base}-upload`} aria-labelledby={`${base}-upload-tab`} hidden={tab !== "upload"}>
          <UploadPanel manager={manager} productId={productId} />
        </div>
        <div role="tabpanel" id={`${base}-library`} aria-labelledby={`${base}-library-tab`} hidden={tab !== "library"}>
          {tab === "library" ? <Library productId={productId} live={live} photos={photos} setPhotos={setPhotos} /> : null}
        </div>
        {manager.result?.message ? <p role="status" className={cn("mt-2 text-sm font-medium", manager.result.ok ? "text-success" : "text-danger")}>{manager.result.message}</p> : null}
      </div>
    </div>
  );
}

function UrlImport({ productId, live, setPhotos, onImported, onUndo, canUndo }: {
  productId?: string; live: boolean; setPhotos: (fn: (p: AdminPhoto[]) => AdminPhoto[]) => void; onImported: (r: Imported) => void; onUndo: () => void; canUndo: boolean;
}) {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [rights, setRights] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const run = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    start(async () => {
      const r = await importFromLink(url.trim()).catch(() => ({ ok: false as const, manual: true, message: "Import is unavailable right now. Enter the details yourself." }));
      setResult(r);
      setRights(false);
      setSaving(null);
      if (r.ok) { setChosen(new Set(r.images.slice(0, 6))); onImported(r); }
    });
  };

  const addPictures = () => start(async () => {
    const urls = [...chosen];
    if (!urls.length || !rights) return;
    if (!productId) {
      // New product: keep the choice and copy the pictures on the first save.
      setPhotos((list) => [...list, ...urls.filter((u) => !list.some((p) => p.src === u)).map((u) => ({ id: `pending-${u}`, src: u, alt: "", isPrimary: false, pending: true }))]);
      setSaving(`${urls.length} picture${urls.length > 1 ? "s" : ""} will be saved to your store when you continue.`);
      return;
    }
    const r = await importProductPhotos(productId, urls, true);
    if (r.photos.length) setPhotos((list) => [...list, ...r.photos.map((p) => ({ ...p, isPrimary: false }))]);
    setSaving(r.message);
  });

  const ok = result?.ok ? result : null;
  return (
    <div className="space-y-2.5">
      <form onSubmit={run} noValidate className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="import-url" className="sr-only">Product page or image link</label>
        <div className="flex h-11 min-w-0 shrink-0 items-center gap-2 rounded-md border sm:flex-1 border-line-strong bg-surface px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-navy">
          <IconLink aria-hidden className="size-4 shrink-0 text-muted" />
          <input id="import-url" type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a product page or image link"
            className="h-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none md:text-sm" autoComplete="off" />
          {url ? <button type="button" onClick={() => { setUrl(""); setResult(null); }} aria-label="Clear link" className="flex size-8 items-center justify-center rounded text-muted hover:text-navy"><IconClose aria-hidden className="size-4" /></button> : null}
        </div>
        <Button type="submit" variant="secondary" disabled={busy || !url.trim()} data-testid="import-product">
          {busy && !ok ? <IconLoading aria-hidden className="animate-spin" /> : <IconDownload aria-hidden />} Import Product
        </Button>
      </form>

      {result && !result.ok ? (
        <Notice tone="warning">{result.message}{!live ? null : " Everything can be filled in by hand below."}</Notice>
      ) : null}

      {ok ? (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-success-50 px-3 py-2 text-sm" role="status">
            <IconSuccess aria-hidden className="size-5 text-success" />
            <span className="font-semibold text-ink">{ok.message}</span>
            <span className="text-xs text-muted">Check every field before publishing.</span>
            <span className="ml-auto flex items-center gap-3">
              {canUndo ? <button type="button" onClick={() => { onUndo(); setResult(null); }} className="font-semibold text-navy underline">Undo</button> : null}
              <a href={ok.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 font-semibold text-navy underline">View source<IconExternal aria-hidden className="size-3.5" /><span className="sr-only"> (opens in a new tab)</span></a>
            </span>
          </div>
          {ok.images.length ? (
            <div role="group" aria-labelledby="found-h" className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span id="found-h" className="text-sm font-semibold text-navy">Pictures found ({ok.images.length})</span>
              <ul className="flex max-w-full gap-1.5 overflow-x-auto">
                {ok.images.map((src, i) => {
                  const on = chosen.has(src);
                  return (
                    <li key={src} className="shrink-0">
                      <label className={cn("relative block size-12 cursor-pointer overflow-hidden rounded-lg border-2 bg-surface", on ? "border-navy" : "border-line-soft")}>
                        <input type="checkbox" className="sr-only" checked={on} onChange={() => setChosen((s) => { const n = new Set(s); if (on) n.delete(src); else n.add(src); return n; })} aria-label={`Use picture ${i + 1}`} />
                        {/* eslint-disable-next-line @next/next/no-img-element -- picture on the source site, shown before it is copied */}
                        <img src={src} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
                        {on ? <span className="absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-navy text-white"><IconSelected aria-hidden className="size-3" strokeWidth={3} /></span> : null}
                      </label>
                    </li>
                  );
                })}
              </ul>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} className="size-4 accent-navy" />
                I have the right to use these pictures in the store
              </label>
              <Button type="button" size="sm" variant="outline" disabled={busy || !rights || !chosen.size || !live} onClick={addPictures}>
                {busy && ok ? <IconLoading aria-hidden className="animate-spin" /> : null}Add {chosen.size} picture{chosen.size === 1 ? "" : "s"}
              </Button>
              {saving ? <p role="status" className="w-full text-sm font-medium text-success">{saving}</p> : null}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function Library({ productId, live, photos, setPhotos }: { productId?: string; live: boolean; photos: AdminPhoto[]; setPhotos: (fn: (p: AdminPhoto[]) => AdminPhoto[]) => void }) {
  const [term, setTerm] = useState("");
  const [items, setItems] = useState<{ term: string; photos: LibraryPhoto[]; message?: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, start] = useTransition();

  useEffect(() => {
    let stale = false;
    const t = setTimeout(() => { void listMediaLibrary(term).then((r) => { if (!stale) setItems({ term, photos: r.photos, message: r.message }); }); }, items ? 250 : 0);
    return () => { stale = true; clearTimeout(t); };
    // Re-query only when the search changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const add = (p: LibraryPhoto) => start(async () => {
    if (!productId) return;
    const r = await addLibraryPhoto(productId, p.id);
    if (r.photos.length) setPhotos((list) => [...list, ...r.photos.map((x) => ({ ...x, isPrimary: false }))]);
    setMessage(r.message);
  });
  const used = new Set(photos.map((p) => p.src));

  return (
    <div className="space-y-2">
      <div className="flex h-10 items-center gap-2 rounded-md border border-line-strong bg-surface px-3">
        <IconSearch aria-hidden className="size-4 text-muted" />
        <label htmlFor="library-search" className="sr-only">Search pictures by product</label>
        <input id="library-search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search by product" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none md:text-sm" />
      </div>
      {!items ? <p className="flex items-center gap-2 text-sm text-muted"><IconLoading aria-hidden className="size-4 animate-spin" /> Loading pictures…</p>
        : items.message ? <p className="text-sm text-danger">{items.message}</p>
        : !items.photos.length ? <p className="text-sm text-muted">{items.term ? "No pictures match." : "No pictures in your store yet. Uploaded and imported pictures appear here."}</p>
        : (
          <ul className="grid max-h-48 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6 lg:grid-cols-8" aria-label="Pictures in your store">
            {items.photos.map((p) => {
              const inUse = used.has(p.src);
              return (
                <li key={p.id}>
                  <button type="button" disabled={busy || inUse || !productId || !live} onClick={() => add(p)} title={inUse ? "Already on this product" : p.product}
                    aria-label={`${inUse ? "Already added" : "Add"}: picture of ${p.product}`}
                    className="relative block aspect-square w-full overflow-hidden rounded-lg border border-line-soft bg-surface enabled:hover:border-navy disabled:opacity-60">
                    {/* eslint-disable-next-line @next/next/no-img-element -- stored picture */}
                    <img src={p.src} alt="" className="size-full object-cover" />
                    {inUse ? <span className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-navy text-white"><IconSelected aria-hidden className="size-3.5" strokeWidth={3} /></span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      {!productId ? <p className="text-xs text-muted">Save the product first (Save as draft), then add pictures from the library.</p> : null}
      {message ? <p role="status" className="text-sm font-medium text-success">{message}</p> : null}
    </div>
  );
}
