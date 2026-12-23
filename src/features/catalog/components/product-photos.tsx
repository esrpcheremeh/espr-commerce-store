"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconBack, IconClose, IconIncrease, IconLoading, IconNext, IconPin, IconReplace } from "@/components/ui/icons";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/cn";
import { PHOTO_BUCKET, PHOTO_TYPES, photoProblem, stagedPath } from "../photo-upload";
import { removeProductPhoto, setPhotoOrder } from "../admin-actions";
import { addLibraryPhoto, attachStagedPhotos, importFromLink, type ImportResult, type LibraryPhoto } from "../import-actions";

export type AdminPhoto = {
  /** The saved image's id, or a temporary id while it is not yet on the product. */
  id: string; src: string; alt: string; isPrimary: boolean;
  /**
   * Not yet on the product: "loading" (a pasted link being fetched, shown straight away), "uploading"
   * (a chosen file), "staged" (in our storage, attached as soon as the draft exists) or "local"
   * (shown only; preview without an admin session).
   */
  state?: "loading" | "uploading" | "staged" | "local";
  path?: string; sourceUrl?: string; libraryId?: string;
};
type Imported = Extract<ImportResult, { ok: true }>;

const MAX_PHOTOS = 20;
let seq = 0;
const tempId = () => `tmp-${Date.now().toString(36)}${(seq++).toString(36)}`;

/** Splits pasted text into web addresses (one per line, space or comma). */
export function linksIn(text: string): string[] {
  const out: string[] = [];
  for (const part of text.split(/[\s,]+/)) {
    const t = part.trim();
    if (!/^(https?:\/\/|www\.)\S+$/i.test(t)) continue;
    // A quick check in the browser; the server applies the full safety rules before fetching anything.
    try {
      const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
      if (u.hostname.includes(".") && !u.username && !u.password && !out.includes(u.href)) out.push(u.href);
    } catch { /* not a web address */ }
  }
  return out;
}

/**
 * The product's pictures, in one list owned here (the gallery, live preview and Review all read it).
 * Pasted links show at once and are copied into our storage on the server; uploads go straight to
 * storage from the browser. Until the draft exists they are kept as staged pictures, then attached in
 * order. Main photo, order, replace and remove follow the list; saved pictures are updated in the DB.
 */
export function usePhotos({ productId, live, initial, onImported }: {
  productId?: string; live: boolean; initial: AdminPhoto[];
  /** A product page's details, offered to the form (only empty fields are filled). */
  onImported: (r: Imported) => void;
}) {
  const [photos, setPhotos] = useState<AdminPhoto[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const syncing = useRef(false);
  const orderDirty = useRef(false);
  const latest = useRef(photos);
  useEffect(() => { latest.current = photos; });

  const replaceOne = (id: string, next: AdminPhoto[]) => setPhotos((list) => list.flatMap((p) => (p.id === id ? next : [p])));
  const room = () => MAX_PHOTOS - latest.current.length;
  const insert = (items: AdminPhoto[], at?: number) => setPhotos((list) => (at === undefined ? [...list, ...items] : [...list.slice(0, at), ...items, ...list.slice(at)]));

  /** Fetches each link; its picture shows straight away while the server copies it. */
  const addLinks = useCallback((urls: string[]) => {
    setError(null);
    const fresh = urls.filter((u) => !latest.current.some((p) => p.src === u || p.sourceUrl === u)).slice(0, Math.max(0, room()));
    if (!fresh.length) return;
    const items = fresh.map((url) => ({ id: tempId(), src: url, alt: "", isPrimary: false, state: "loading" as const, sourceUrl: url }));
    insert(items);
    for (const item of items) {
      // Preview without an admin session: the picture is only shown (the example site still imports).
      if (!live && new URL(item.src).hostname !== "import.example") {
        replaceOne(item.id, [{ ...item, state: "local" }]);
        setError("Sign in with an admin account to save images.");
        continue;
      }
      void importFromLink(item.src)
        .catch(() => ({ ok: false as const, manual: true, message: "Couldn't reach that site." }))
        .then((r) => {
          if (!r.ok) { replaceOne(item.id, []); setError(`${r.message.replace(/\.$/, "")}.`); return; }
          const stored: AdminPhoto[] = r.photos.map((p) => ({ id: tempId(), src: p.src, alt: "", isPrimary: false, state: p.path ? "staged" : "local", path: p.path, sourceUrl: p.sourceUrl }));
          replaceOne(item.id, stored);
          if (r.kind === "page") onImported(r);
          if (!stored.length) setError("No image could be fetched from that page.");
          else if (r.failed) setError(`${r.failed} image${r.failed > 1 ? "s" : ""} couldn't be fetched.`);
        });
    }
  }, [onImported, live]);

  /** Chosen files go straight to storage (JPEG, PNG or WebP, up to 5 MB each). */
  const upload = useCallback(async (files: File[], at?: number) => {
    setError(null);
    const sb = live ? getSupabaseBrowserClient() : null;
    if (!sb) { setError("Sign in with an admin account to upload images."); return false; }
    const accepted: { file: File; item: AdminPhoto }[] = [];
    for (const file of files.slice(0, Math.max(0, room() + (at === undefined ? 0 : 1)))) {
      const problem = photoProblem(file);
      if (problem) { setError(`${file.name}: ${problem}`); continue; }
      accepted.push({ file, item: { id: tempId(), src: URL.createObjectURL(file), alt: file.name, isPrimary: false, state: "uploading" } });
    }
    insert(accepted.map((a) => a.item), at);
    let ok = accepted.length > 0;
    for (const { file, item } of accepted) {
      const path = stagedPath(file.type);
      const { error: failed } = await sb.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (failed) { ok = false; replaceOne(item.id, []); setError(`${file.name} wasn't uploaded. Please try again.`); }
      else {
        const src = sb.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
        // Keep showing the chosen file until the stored copy has loaded, so the picture never blinks.
        await new Promise<void>((done) => { const img = new Image(); img.onload = img.onerror = () => done(); img.src = src; });
        replaceOne(item.id, [{ ...item, src, state: "staged", path }]);
      }
      URL.revokeObjectURL(item.src);
    }
    return ok;
  }, [live]);

  const addFromLibrary = useCallback((p: LibraryPhoto) => {
    if (latest.current.some((x) => x.src === p.src) || room() <= 0) return;
    insert([{ id: tempId(), src: p.src, alt: "", isPrimary: false, state: "staged", libraryId: p.id }]);
  }, []);

  const reorder = (fn: (list: AdminPhoto[]) => AdminPhoto[]) => { orderDirty.current = true; setPhotos(fn); };
  const makeMain = (id: string) => reorder((list) => { const p = list.find((x) => x.id === id); return p ? [p, ...list.filter((x) => x.id !== id)] : list; });
  const move = (id: string, d: -1 | 1) => reorder((list) => {
    const next = [...list];
    const from = next.findIndex((p) => p.id === id);
    const to = from + d;
    if (from < 0 || to < 0 || to >= next.length) return list;
    [next[from], next[to]] = [next[to]!, next[from]!];
    return next;
  });
  const remove = useCallback(async (p: AdminPhoto) => {
    setError(null);
    if (p.state === "loading" || p.state === "uploading") return;
    if (p.state) {
      setPhotos((list) => list.filter((x) => x.id !== p.id));
      // Stored but never attached: delete the file (pictures from the library stay).
      if (p.path) void getSupabaseBrowserClient()?.storage.from(PHOTO_BUCKET).remove([p.path]);
      return;
    }
    const r = await removeProductPhoto(p.id).catch(() => ({ ok: false, message: "Not removed. Check your connection." }));
    if (r.ok) { orderDirty.current = true; setPhotos((list) => list.filter((x) => x.id !== p.id)); }
    else setError(r.message);
  }, []);
  /** A new file takes the picture's place. */
  const replace = useCallback(async (p: AdminPhoto, file: File) => {
    const at = latest.current.findIndex((x) => x.id === p.id);
    if (at < 0) return;
    orderDirty.current = true;
    if (await upload([file], at)) await remove(p);
  }, [upload, remove]);

  // Attach staged pictures once the draft exists, then save the order shown here.
  useEffect(() => {
    if (!productId || !live || syncing.current) return;
    const staged = photos.filter((p) => p.state === "staged");
    const busy = photos.some((p) => p.state === "loading" || p.state === "uploading");
    if (!staged.length && (!orderDirty.current || busy)) return;
    syncing.current = true;
    void (async () => {
      const files = staged.filter((p) => p.path);
      const saved = new Map<string, AdminPhoto>();
      if (files.length) {
        const r = await attachStagedPhotos(productId, files.map((p) => ({ path: p.path!, sourceUrl: p.sourceUrl }))).catch(() => null);
        for (const s of r?.photos ?? []) { const p = files.find((f) => f.path === s.path); if (p) saved.set(p.id, { id: s.id, src: s.src, alt: s.alt, isPrimary: false }); }
        if (!r || r.failed.length) setError(r?.message || "Some images weren't saved. Please try again.");
      }
      for (const p of staged.filter((x) => x.libraryId)) {
        const r = await addLibraryPhoto(productId, p.libraryId).catch(() => null);
        const s = r?.photos[0];
        if (s) saved.set(p.id, { id: s.id, src: s.src, alt: s.alt, isPrimary: false });
        else setError(r?.message || "That image wasn't added.");
      }
      const list = latest.current.map((p) => saved.get(p.id) ?? p);
      if (saved.size) setPhotos((now) => now.map((p) => saved.get(p.id) ?? p));
      if (!list.some((p) => p.state === "loading" || p.state === "uploading")) {
        const order = list.filter((p) => !p.state).map((p) => p.id);
        orderDirty.current = false;
        if (order.length) {
          const r = await setPhotoOrder(productId, order).catch(() => null);
          if (!r?.ok) setError(r?.message || "Order not saved. Please try again.");
        }
      }
      syncing.current = false;
      setTick((n) => n + 1); // picks up changes made meanwhile
    })();
  }, [photos, productId, live, tick]);

  return { photos, error, setError, addLinks, upload, addFromLibrary, makeMain, move, remove, replace };
}

export type PhotoStore = ReturnType<typeof usePhotos>;

/** The main picture large, the others as compact thumbnails beside or below it, then "Add more". */
export function PhotoGallery({ store, onAddMore }: { store: PhotoStore; onAddMore: () => void }) {
  const { photos } = store;
  const [main, ...rest] = photos;
  if (!main) return null;
  return (
    <ul aria-label="Product images" className="grid grid-cols-4 gap-2 sm:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
      <Tile key={main.id} p={main} index={0} count={photos.length} store={store} className="col-span-4 aspect-[4/3] sm:col-span-1 sm:row-span-2 sm:aspect-auto sm:min-h-44" />
      {rest.map((p, i) => <Tile key={p.id} p={p} index={i + 1} count={photos.length} store={store} className="aspect-[4/3]" />)}
      {photos.length < MAX_PHOTOS ? (
        <li className="aspect-[4/3]">
          <button type="button" onClick={onAddMore} className="flex size-full flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-dashed border-line-strong text-sm font-semibold text-navy hover:border-navy hover:bg-canvas">
            <IconIncrease aria-hidden className="size-5" />Add more
          </button>
        </li>
      ) : null}
    </ul>
  );
}

function Tile({ p, index, count, store, className }: { p: AdminPhoto; index: number; count: number; store: PhotoStore; className?: string }) {
  const file = useRef<HTMLInputElement>(null);
  const busy = p.state === "loading" || p.state === "uploading";
  const n = index + 1;
  const main = index === 0;
  return (
    <li className={cn("group relative overflow-hidden rounded-lg border bg-surface", main ? "border-2 border-navy/50 ring-2 ring-navy/10" : "border-line-soft", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- stored pictures, or a pasted link shown while it is copied */}
      <img src={p.src} alt={p.alt || `Image ${n}`} referrerPolicy="no-referrer" className={cn("absolute inset-0 size-full object-contain p-1", busy && "opacity-70")}
        onLoad={(e) => { e.currentTarget.style.visibility = ""; }}
        onError={(e) => { if (p.state === "loading") e.currentTarget.style.visibility = "hidden"; }} />
      {main ? <span className="absolute top-1.5 left-1.5 rounded bg-navy px-1.5 py-0.5 text-[0.6875rem] font-semibold text-white">Main</span> : null}
      {busy ? (
        <span className="absolute inset-0 flex items-center justify-center"><IconLoading aria-label={p.state === "uploading" ? "Uploading" : "Fetching image"} className="size-6 animate-spin text-navy" /></span>
      ) : (
        <div className="absolute inset-x-0 bottom-0 flex justify-center gap-0.5 bg-surface/95 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
          {!main ? <TileButton label={`Make image ${n} the main image`} onClick={() => store.makeMain(p.id)}><IconPin aria-hidden /></TileButton> : null}
          {index > 0 ? <TileButton label={`Move image ${n} earlier`} onClick={() => store.move(p.id, -1)}><IconBack aria-hidden /></TileButton> : null}
          {index < count - 1 ? <TileButton label={`Move image ${n} later`} onClick={() => store.move(p.id, 1)}><IconNext aria-hidden /></TileButton> : null}
          <TileButton label={`Replace image ${n}`} onClick={() => file.current?.click()}><IconReplace aria-hidden /></TileButton>
          <TileButton label={`Remove image ${n}`} onClick={() => void store.remove(p)} danger><IconClose aria-hidden /></TileButton>
          <input ref={file} type="file" accept={Object.keys(PHOTO_TYPES).join(",")} className="sr-only" tabIndex={-1} aria-hidden
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void store.replace(p, f); }} />
        </div>
      )}
    </li>
  );
}

function TileButton({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}
      className={cn("flex size-8 items-center justify-center rounded text-navy hover:bg-canvas [&_svg]:size-4", danger && "text-danger")}>
      {children}
    </button>
  );
}
