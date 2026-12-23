"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Combobox, filterOptions } from "@/components/ui/combobox";
import { FieldError } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { IconClose, IconExternal, IconImage, IconLink, IconLoading, IconSearch, IconSuccess } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { findDuplicates, type CatalogEntry } from "../product-codes";
import { importFromLink, type ImportResult } from "../import-actions";
import type { EditorCatalog } from "../server/admin-catalog";
import type { AdminPhoto } from "./product-photos";
import type { EditorCategory } from "./product-editor";

type Imported = Extract<ImportResult, { ok: true }>;
const REASON = { sku: "same SKU", slug: "same URL", name: "same name", similar: "similar name" } as const;
const IMPORT_DELAY_MS = 500;

/** Looks like a web address (with or without https://). */
export function asLink(text: string): string | null {
  const t = text.trim();
  if (!/^(https?:\/\/|www\.)\S+$/i.test(t)) return null;
  // A quick check in the browser; the server applies the full safety rules before reading anything.
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return u.hostname.includes(".") && !u.username && !u.password ? u.href : null;
  } catch { return null; }
}

/**
 * The starting point of the editor: one box for the product's name or a link. A name searches the
 * catalogue (picking a product copies its brand and category); a link shows its picture at once, then
 * reads the page on the server and fills the form for review. Nothing is filled that the page or the
 * catalogue does not state.
 */
export function ProductStart({ name, onName, onPickExisting, error, catalog, categories, productId, skus, slug, photos, onLinkPhoto, onImported, onUndo, imported, live, rights, onRights }: {
  name: string; onName: (name: string) => void; onPickExisting: (e: CatalogEntry) => void; error?: string;
  catalog: EditorCatalog; categories: EditorCategory[]; productId?: string; skus: string[]; slug: string;
  photos: AdminPhoto[]; onLinkPhoto: (src: string) => void;
  onImported: (r: Imported) => void; onUndo: () => void; imported: Imported | null; live: boolean;
  rights: boolean; onRights: (v: boolean) => void;
}) {
  const [link, setLink] = useState<string | null>(null);
  const [state, setState] = useState<{ link: string; busy: boolean; message?: string } | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const url = link ? asLink(link) : null;

  // A link is read shortly after it is pasted or typed; its picture shows as soon as it loads.
  useEffect(() => {
    if (!url) return;
    let stale = false;
    const t = setTimeout(() => {
      setState({ link: url, busy: true });
      void importFromLink(url)
        .catch(() => ({ ok: false as const, manual: true, message: "Import is unavailable right now. Enter the details yourself." }))
        .then((r) => {
          if (stale) return;
          if (r.ok) { onImported(r); setLink(null); setState(null); }
          else setState({ link: url, busy: false, message: r.message });
        });
    }, IMPORT_DELAY_MS);
    return () => { stale = true; clearTimeout(t); };
    // Runs once per link; the callbacks are stable for that link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  const others = catalog.entries.filter((e) => e.id !== productId);
  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? "";
  const nameItems = !link && name.trim().length >= 2 ? filterOptions(others, name, (e) => e.name, 6) : [];
  const duplicates = link ? [] : findDuplicates({ id: productId, name, slug, skus }, others);
  const linkPhotos = photos.filter((p) => p.pending);
  const cover = photos.find((p) => !p.uploading) ?? photos[0];
  const failed = state && !state.busy && state.message ? state : null;
  const pictureFromLink = failed && photos.some((p) => p.src === failed.link);

  const onText = (text: string) => {
    if (asLink(text)) { setLink(text); return; }
    setLink(null);
    setState(null);
    onName(text);
  };

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-navy">Product name or online URL <span aria-hidden className="text-accent">*</span></label>
        <div className="relative">
          <span aria-hidden className="pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 text-muted">{link ? <IconLink className="size-4" /> : <IconSearch className="size-4" />}</span>
          <Combobox
            id="name" value={link ?? name} onChange={onText} items={nameItems} onPick={onPickExisting} maxLength={2048} className="pl-9 pr-10"
            placeholder="Type a name or paste a link" aria-invalid={!!error} aria-describedby={error ? "name-error" : undefined}
            itemKey={(e) => e.id} itemLabel={(e) => `${e.name}, ${categoryName(e.categoryId) || "no category"}`}
            renderItem={(e) => <span className="flex min-w-0 flex-1 items-center justify-between gap-3"><span className="truncate">{e.name}</span><span className="shrink-0 text-xs text-muted">{categoryName(e.categoryId)}{e.status !== "active" ? ` · ${e.status}` : ""}</span></span>}
          />
          {link ? (
            <button type="button" onClick={() => { setLink(null); setState(null); }} aria-label="Clear link" className="absolute top-1/2 right-1.5 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded text-muted hover:text-navy">
              {state?.busy ? <IconLoading aria-hidden className="size-4 animate-spin" /> : <IconClose aria-hidden className="size-4" />}
            </button>
          ) : null}
        </div>
        {error ? <FieldError id="name-error">{error}</FieldError> : null}
        {/* The pasted link shown as a picture straight away, when it is one. */}
        {url && shown !== url ? (
          // eslint-disable-next-line @next/next/no-img-element -- checks whether the link is a picture; never shown
          <img src={url} alt="" hidden referrerPolicy="no-referrer" onLoad={() => { setShown(url); onLinkPhoto(url); }} />
        ) : null}
      </div>

      {failed && !pictureFromLink ? <Notice tone="warning">{failed.message}</Notice> : null}
      {duplicates.length ? (
        <Notice tone="warning">
          Possible duplicate:{" "}
          {duplicates.map((d, i) => (
            <span key={d.entry.id}>{i ? ", " : ""}<Link href={`/admin/products/${d.entry.id}/edit`} className="font-semibold underline">{d.entry.name}</Link> ({REASON[d.reason]})</span>
          ))}
        </Notice>
      ) : null}

      {cover || imported ? (
        <div className="flex gap-3 rounded-xl border border-line-soft p-2.5">
          <div className="size-20 shrink-0 overflow-hidden rounded-lg border border-line-soft bg-canvas sm:size-24">
            {/* eslint-disable-next-line @next/next/no-img-element -- stored photo or the pasted link's picture */}
            {cover ? <img src={cover.src} alt="" referrerPolicy="no-referrer" className="size-full object-contain" /> : <IconImage aria-hidden className="m-auto mt-7 size-6 text-muted" />}
          </div>
          <div className="min-w-0 flex-1 space-y-1 text-sm">
            <p className="truncate font-semibold text-ink">{name || "New product"}</p>
            {imported ? (
              <p className="flex flex-wrap items-center gap-x-3 text-muted" role="status">
                <span>Details from {imported.siteName ?? imported.host}. Check them.</span>
                <button type="button" onClick={onUndo} className="font-semibold text-navy underline">Undo</button>
                <a href={imported.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 font-semibold text-navy underline">Source<IconExternal aria-hidden className="size-3.5" /><span className="sr-only"> (opens in a new tab)</span></a>
              </p>
            ) : pictureFromLink ? <p className="text-muted">Picture from the link. Enter the details yourself.</p> : null}
            <p className={cn("flex items-center gap-1.5 font-medium", photos.length ? "text-success" : "text-muted")}>
              {photos.length ? <><IconSuccess aria-hidden className="size-4" />{photos.length > 1 ? `${photos.length} images` : "Image available"}</> : "No image yet"}
            </p>
            {linkPhotos.length ? (
              <label className="flex min-h-9 items-center gap-2">
                <input type="checkbox" className="size-4 accent-navy" checked={rights} onChange={(e) => onRights(e.target.checked)} disabled={!live} />
                <span>I have the right to use {linkPhotos.length > 1 ? `these ${linkPhotos.length} pictures` : "this picture"} in the store</span>
              </label>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
