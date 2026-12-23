"use client";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { IconLoading, IconMediaLibrary, IconSearch, IconSelected } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { addLibraryPhoto, listMediaLibrary, type LibraryPhoto } from "../import-actions";
import { PhotoGrid, UploadButton, type AdminPhoto, type PhotoManager } from "./product-photos";

/**
 * Images: the product's photos, upload from this device, and the store's media library (pictures
 * already in our storage). Pictures from a pasted link appear here at once and are copied into our
 * storage after the admin confirms the store may use them.
 */
export function ImagesPanel({ productId, live, photos, setPhotos, manager }: {
  productId?: string; live: boolean; photos: AdminPhoto[]; setPhotos: (fn: (p: AdminPhoto[]) => AdminPhoto[]) => void; manager: PhotoManager;
}) {
  const [library, setLibrary] = useState(false);
  return (
    <div className="space-y-2.5">
      <PhotoGrid photos={photos} manager={manager} />
      <div className="flex flex-wrap items-center gap-2">
        <UploadButton manager={manager} productId={productId} />
        <Button type="button" variant="outline" size="sm" aria-expanded={library} aria-controls="media-library" onClick={() => setLibrary((o) => !o)}>
          <IconMediaLibrary aria-hidden /> Media library
        </Button>
        {!productId ? <span className="text-xs text-muted">Enter the name and category first.</span> : photos.length ? null : <span className="text-xs text-muted">A product needs one photo before it can be published.</span>}
      </div>
      {library ? <div id="media-library"><Library productId={productId} live={live} photos={photos} setPhotos={setPhotos} /></div> : null}
      {manager.result?.message ? <p role="status" className={cn("text-sm font-medium", manager.result.ok ? "text-success" : "text-danger")}>{manager.result.message}</p> : null}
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
      {message ? <p role="status" className="text-sm font-medium text-success">{message}</p> : null}
    </div>
  );
}
