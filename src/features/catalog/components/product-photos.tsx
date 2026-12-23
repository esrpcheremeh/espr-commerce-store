"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { IconBack, IconDelete, IconImage, IconLoading, IconNext, IconUpload } from "@/components/ui/icons";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/cn";
import { PHOTO_BUCKET, PHOTO_TYPES, photoPath, photoProblem } from "../photo-upload";
import { addProductPhoto, moveProductPhoto, removeProductPhoto, type PhotoActionResult } from "../admin-actions";

export type AdminPhoto = {
  id: string; src: string; alt: string; isPrimary: boolean;
  /** Shown from the chosen file while it uploads. */
  uploading?: boolean;
  /** Imported picture for a product not saved yet: copied into storage on the first save. */
  pending?: boolean;
};

/**
 * A product's photos: upload (straight to storage from the browser), reorder and remove. Each upload
 * shows at once from the chosen file, then the saved copy replaces it. The list is owned by the
 * editor, so the live preview and Review show the same photos straight away.
 */
export function usePhotoManager({ productId, onChange }: { productId?: string; onChange: (update: (photos: AdminPhoto[]) => AdminPhoto[]) => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [result, setResult] = useState<PhotoActionResult | null>(null);
  const [uploading, setUploading] = useState(0);

  async function upload(files: File[]) {
    if (!files.length || !productId) return;
    const sb = getSupabaseBrowserClient();
    if (!sb) return setResult({ ok: false, message: "Uploads are unavailable right now." });
    const accepted: { file: File; tempId: string; preview: string }[] = [];
    for (const file of files.slice(0, 8)) {
      const problem = photoProblem(file);
      if (problem) { setResult({ ok: false, message: `${file.name}: ${problem}` }); continue; }
      accepted.push({ file, tempId: `uploading-${crypto.randomUUID()}`, preview: URL.createObjectURL(file) });
    }
    setUploading((n) => n + accepted.length);
    onChange((list) => [...list, ...accepted.map((a) => ({ id: a.tempId, src: a.preview, alt: a.file.name, isPrimary: false, uploading: true }))]);
    let added = 0;
    for (const a of accepted) {
      const path = photoPath(productId, a.file.type);
      const { error } = await sb.storage.from(PHOTO_BUCKET).upload(path, a.file, { contentType: a.file.type, cacheControl: "31536000", upsert: false });
      const r: PhotoActionResult = error ? { ok: false, message: `${a.file.name} was not uploaded. Please try again.` } : await addProductPhoto(productId, path);
      if (r.ok && r.photo) {
        added++;
        const saved = r.photo;
        // Keep showing the local file until the saved copy has loaded, so the photo never blinks.
        await new Promise<void>((done) => { const img = new Image(); img.onload = img.onerror = () => done(); img.src = saved.src; });
        onChange((list) => list.map((p) => (p.id === a.tempId ? { ...saved, isPrimary: false } : p)));
      } else {
        onChange((list) => list.filter((p) => p.id !== a.tempId));
        setResult(r);
      }
      setUploading((n) => n - 1);
      URL.revokeObjectURL(a.preview);
    }
    if (added) {
      setResult({ ok: true, message: added > 1 ? `${added} photos added.` : "Photo added." });
      router.refresh();
    }
  }

  const act = (id: string, fn: () => Promise<PhotoActionResult>, apply: (list: AdminPhoto[]) => AdminPhoto[]) => {
    setBusyId(id);
    start(async () => {
      const r = await fn();
      if (r.ok) onChange(apply);
      setResult(r);
      setBusyId(null);
      router.refresh();
    });
  };
  const shift = (list: AdminPhoto[], id: string, d: -1 | 1) => {
    const next = [...list];
    const from = next.findIndex((p) => p.id === id);
    const to = from + d;
    if (from < 0 || to < 0 || to >= next.length) return list;
    [next[from], next[to]] = [next[to]!, next[from]!];
    return next;
  };
  const move = (p: AdminPhoto, d: -1 | 1) => (p.pending ? onChange((l) => shift(l, p.id, d)) : act(p.id, () => moveProductPhoto(p.id, d), (l) => shift(l, p.id, d)));
  const remove = (p: AdminPhoto) => (p.pending ? onChange((l) => l.filter((x) => x.id !== p.id)) : act(p.id, () => removeProductPhoto(p.id), (l) => l.filter((x) => x.id !== p.id)));

  return { upload, uploading, pending, busyId, result, setResult, move, remove };
}

export type PhotoManager = ReturnType<typeof usePhotoManager>;

/** Large photo with a thumbnail strip; the chosen photo can be moved or removed. The first photo is the cover. */
export function EditorGallery({ photos, manager, selected, onSelect }: { photos: AdminPhoto[]; manager: PhotoManager; selected: number; onSelect: (i: number) => void }) {
  const strip = useRef<HTMLUListElement>(null);
  const i = Math.min(selected, Math.max(photos.length - 1, 0));
  const p = photos[i];
  const busy = manager.pending || !!p?.uploading;
  return (
    <div className="space-y-2">
      <div className={cn("relative overflow-hidden rounded-xl border border-line-soft bg-canvas", p ? "aspect-[4/3]" : "h-36 md:h-auto md:aspect-[4/3]")}>
        {p ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- photos come from storage, approved hosts or a pending import */}
            <img src={p.src} alt={p.alt} className={cn("size-full object-contain", p.uploading && "opacity-80")} />
            {i === 0 ? <span className="absolute top-2 left-2 rounded bg-navy px-2 py-0.5 text-xs font-semibold text-white">Cover</span> : null}
            {p.pending ? <span className="absolute top-2 right-2 rounded bg-warning-50 px-2 py-0.5 text-xs font-semibold text-ink">Saved when you continue</span> : null}
            {p.uploading ? <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-navy/80 py-1.5 text-xs font-semibold text-white"><IconLoading aria-hidden className="size-3.5 animate-spin" /> Uploading</span> : null}
            <div className="absolute right-2 bottom-2 flex gap-1 rounded-lg bg-surface/95 p-0.5 shadow-sm">
              <Button type="button" size="icon" variant="ghost" className="size-9" disabled={busy || i === 0} aria-label={i === 1 ? "Make cover photo" : "Move photo earlier"} title={i === 1 ? "Make cover photo" : "Move earlier"} onClick={() => { manager.move(p, -1); onSelect(i - 1); }}>
                {manager.busyId === p.id ? <IconLoading aria-hidden className="animate-spin" /> : <IconBack aria-hidden />}
              </Button>
              <Button type="button" size="icon" variant="ghost" className="size-9" disabled={busy || i === photos.length - 1} aria-label="Move photo later" title="Move later" onClick={() => { manager.move(p, 1); onSelect(i + 1); }}><IconNext aria-hidden /></Button>
              <Button type="button" size="icon" variant="ghost" className="size-9 text-danger" disabled={busy} aria-label={`Remove photo ${i + 1}`} title="Remove" onClick={() => { manager.remove(p); onSelect(Math.max(0, i - 1)); }}><IconDelete aria-hidden /></Button>
            </div>
          </>
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center text-sm text-muted">
            <IconImage aria-hidden className="size-8" />
            Import from a link, upload or pick from the library. A product needs one photo before it can be published.
          </div>
        )}
      </div>
      {photos.length > 1 ? (
        <div className="flex items-center gap-1">
          <Button type="button" size="icon" variant="ghost" className="size-8 shrink-0" aria-label="Scroll photos left" onClick={() => strip.current?.scrollBy({ left: -160, behavior: "smooth" })}><IconBack aria-hidden /></Button>
          <ul ref={strip} className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none]" aria-label="Product photos">
            {photos.map((ph, n) => (
              <li key={ph.id} className="shrink-0">
                <button type="button" onClick={() => onSelect(n)} aria-label={`Show photo ${n + 1}`} aria-current={n === i ? "true" : undefined}
                  className={cn("block size-14 overflow-hidden rounded-lg border-2 bg-canvas", n === i ? "border-navy" : "border-line-soft hover:border-line-strong")}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
                  <img src={ph.src} alt="" className="size-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
          <Button type="button" size="icon" variant="ghost" className="size-8 shrink-0" aria-label="Scroll photos right" onClick={() => strip.current?.scrollBy({ left: 160, behavior: "smooth" })}><IconNext aria-hidden /></Button>
        </div>
      ) : null}
    </div>
  );
}

/** Upload tab: choose files from this device. */
export function UploadPanel({ manager, productId }: { manager: PhotoManager; productId?: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <input ref={input} id="photo-upload" type="file" accept={Object.keys(PHOTO_TYPES).join(",")} multiple className="sr-only"
        onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; void manager.upload(files); }} />
      <Button type="button" variant="outline" disabled={manager.pending || !productId} onClick={() => input.current?.click()}>
        {manager.uploading ? <IconLoading aria-hidden className="animate-spin" /> : <IconUpload aria-hidden />}{manager.uploading ? `Uploading ${manager.uploading}…` : "Upload photos"}
      </Button>
      <p className="text-xs text-muted">{productId ? "JPEG, PNG or WebP, up to 5 MB each." : "Save the product first (Save as draft), then upload."}</p>
    </div>
  );
}
