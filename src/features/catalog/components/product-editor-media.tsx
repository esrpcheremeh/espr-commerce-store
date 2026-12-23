"use client";
import { useEffect, useRef, useState } from "react";
import { IconClose, IconError, IconLink, IconLoading, IconMediaLibrary, IconSearch, IconSelected, IconSuccess, IconUpload } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { PHOTO_TYPES } from "../photo-upload";
import { listMediaLibrary, type LibraryPhoto } from "../import-actions";
import { PhotoGallery, linksIn, type PhotoStore } from "./product-photos";

type Tab = "url" | "upload" | "library";
const TABS: { id: Tab; label: string; Icon: typeof IconLink }[] = [
  { id: "url", label: "From URL", Icon: IconLink },
  { id: "upload", label: "Upload Images", Icon: IconUpload },
  { id: "library", label: "Media Library", Icon: IconMediaLibrary },
];

/**
 * Images: paste one or more links (a picture or a product page) and they appear at once; or upload, or
 * pick from the store's media library. All three fill the same gallery below.
 */
export function ImageSources({ store, live }: { store: PhotoStore; live: boolean }) {
  const [tab, setTab] = useState<Tab>("url");
  const [text, setText] = useState("");
  const [lastLinks, setLastLinks] = useState<string[]>([]);
  const urlInput = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const fetching = store.photos.some((p) => p.state === "loading");
  const fromLinks = lastLinks.length > 0 && !fetching && !store.error && store.photos.some((p) => p.sourceUrl && lastLinks.includes(p.sourceUrl));

  const take = (value: string) => {
    const links = linksIn(value);
    if (!links.length) { setText(value); return; }
    store.addLinks(links);
    setLastLinks(links);
    setText(links.length > 1 ? "" : links[0]!);
  };
  const addMore = () => {
    if (tab === "upload") files.current?.click();
    else { setTab("url"); setText(""); window.setTimeout(() => urlInput.current?.focus(), 0); }
  };
  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    const next = (i + d + TABS.length) % TABS.length;
    setTab(TABS[next]!.id);
    tabs.current[next]?.focus();
  };

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Add images" className="flex gap-1 overflow-x-auto border-b border-line-soft">
        {TABS.map((t, i) => (
          <button key={t.id} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`img-tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`img-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1} onKeyDown={(e) => onTabKey(e, i)} onClick={() => setTab(t.id)}
            className={cn("-mb-px flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-2 text-sm font-semibold whitespace-nowrap sm:gap-2 md:px-4",
              tab === t.id ? "border-accent text-accent" : "border-transparent text-muted hover:text-navy")}>
            <t.Icon aria-hidden className="size-[1.1rem]" />{t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`img-panel-${tab}`} aria-labelledby={`img-tab-${tab}`}>
        {tab === "url" ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <IconLink aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <label htmlFor="image-url" className="sr-only">Image or product page URL</label>
              <input
                ref={urlInput} id="image-url" type="url" inputMode="url" autoComplete="off" value={text} maxLength={8000}
                placeholder="Paste an image or product link (several at once is fine)"
                onChange={(e) => take(e.target.value)}
                onPaste={(e) => { const t = e.clipboardData.getData("text"); if (linksIn(t).length) { e.preventDefault(); take(t); } }}
                aria-describedby={store.error ? "image-url-error" : undefined} aria-invalid={!!store.error}
                className="h-11 w-full rounded-md border border-line-strong bg-surface pr-10 pl-9 text-base text-ink outline-none focus:border-navy focus:ring-2 focus:ring-navy/15 md:text-sm"
              />
              {text ? (
                <button type="button" aria-label="Clear link" onClick={() => { setText(""); setLastLinks([]); store.setError(null); urlInput.current?.focus(); }}
                  className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded text-muted hover:text-navy">
                  <IconClose aria-hidden className="size-4" />
                </button>
              ) : null}
            </div>
            <LinkStatus fetching={fetching} added={fromLinks} />
          </div>
        ) : tab === "upload" ? (
          <button type="button" onClick={() => files.current?.click()} disabled={!live}
            className="flex min-h-20 w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-line-strong px-3 text-sm text-muted enabled:hover:border-navy enabled:hover:text-navy disabled:opacity-60">
            <span className="flex items-center gap-2 font-semibold text-navy"><IconUpload aria-hidden className="size-5" />Choose images</span>
            <span className="text-xs">{live ? "JPEG, PNG or WebP, up to 5 MB each" : "Sign in with an admin account to upload images."}</span>
          </button>
        ) : (
          <Library store={store} live={live} />
        )}
        <input ref={files} id="photo-upload" type="file" accept={Object.keys(PHOTO_TYPES).join(",")} multiple className="sr-only" tabIndex={-1}
          aria-label="Upload images" onChange={(e) => { const list = Array.from(e.target.files ?? []); e.target.value = ""; void store.upload(list); }} />
      </div>

      {store.error ? <p id="image-url-error" role="alert" className="flex items-center gap-1.5 text-sm font-medium text-danger"><IconError aria-hidden className="size-4 shrink-0" />{store.error}</p> : null}
      <PhotoGallery store={store} onAddMore={addMore} />
    </div>
  );
}

function LinkStatus({ fetching, added }: { fetching: boolean; added: boolean }) {
  if (fetching) return <span role="status" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-md bg-canvas px-3 text-sm font-semibold text-muted"><IconLoading aria-hidden className="size-4 animate-spin" />Fetching…</span>;
  if (added) return <span role="status" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-md bg-success-50 px-3 text-sm font-semibold text-success"><IconSuccess aria-hidden className="size-5" />Image added</span>;
  return null;
}

function Library({ store, live }: { store: PhotoStore; live: boolean }) {
  const [term, setTerm] = useState("");
  const [items, setItems] = useState<{ term: string; photos: LibraryPhoto[]; message?: string } | null>(null);

  useEffect(() => {
    let stale = false;
    const t = setTimeout(() => { void listMediaLibrary(term).then((r) => { if (!stale) setItems({ term, photos: r.photos, message: r.message }); }); }, items ? 250 : 0);
    return () => { stale = true; clearTimeout(t); };
    // Re-query only when the search changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const used = new Set(store.photos.map((p) => p.src));
  return (
    <div id="media-library" className="space-y-2">
      <div className="flex h-10 items-center gap-2 rounded-md border border-line-strong bg-surface px-3">
        <IconSearch aria-hidden className="size-4 text-muted" />
        <label htmlFor="library-search" className="sr-only">Search pictures by product</label>
        <input id="library-search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search by product" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none md:text-sm" />
      </div>
      {!items ? <p className="flex items-center gap-2 text-sm text-muted"><IconLoading aria-hidden className="size-4 animate-spin" /> Loading pictures…</p>
        : items.message ? <p className="text-sm text-danger">{items.message}</p>
        : !items.photos.length ? <p className="text-sm text-muted">{items.term ? "No pictures match." : "No pictures in your store yet."}</p>
        : (
          <ul className="grid max-h-40 grid-cols-5 gap-2 overflow-y-auto sm:grid-cols-8" aria-label="Pictures in your store">
            {items.photos.map((p) => {
              const inUse = used.has(p.src);
              return (
                <li key={p.id}>
                  <button type="button" disabled={inUse || !live} onClick={() => store.addFromLibrary(p)} title={inUse ? "Already on this product" : p.product}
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
    </div>
  );
}
