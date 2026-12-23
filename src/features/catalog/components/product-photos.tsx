"use client";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { IconBack, IconDelete, IconLoading, IconNext, IconUpload } from "@/components/ui/icons";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/cn";
import { PHOTO_BUCKET, PHOTO_TYPES, photoPath, photoProblem } from "../photo-upload";
import { addProductPhoto, moveProductPhoto, removeProductPhoto, type PhotoActionResult } from "../admin-actions";

export type AdminPhoto = {
  id: string; src: string; alt: string; isPrimary: boolean;
  /** Shown from the chosen file while it uploads. */
  uploading?: boolean;
  /** Picture from a link, shown straight away: copied into storage once the admin confirms the rights. */
  pending?: boolean;
};

/**
 * A product's photos: upload (straight to storage from the browser), reorder and remove. Each upload
 * shows at once from the chosen file, then the saved copy replaces it. The list is owned by the
 * editor (the single copy on screen), so the live preview and Review show the same photos straight away.
 */
export function usePhotoManager({ productId, onChange }: { productId?: string; onChange: (update: (photos: AdminPhoto[]) => AdminPhoto[]) => void }) {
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
    }
  }

  const act = (id: string, fn: () => Promise<PhotoActionResult>, apply: (list: AdminPhoto[]) => AdminPhoto[]) => {
    setBusyId(id);
    start(async () => {
      const r = await fn();
      if (r.ok) onChange(apply);
      setResult(r);
      setBusyId(null);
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

/** The product's photos as a compact grid: the first is the cover; each can be moved or removed. */
export function PhotoGrid({ photos, manager }: { photos: AdminPhoto[]; manager: PhotoManager }) {
  if (!photos.length) return null;
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6" aria-label="Product photos">
      {photos.map((p, i) => {
        const busy = manager.pending || !!p.uploading;
        return (
          <li key={p.id} className="group relative aspect-square overflow-hidden rounded-lg border border-line-soft bg-canvas">
            {/* eslint-disable-next-line @next/next/no-img-element -- photos come from storage, approved hosts or a pasted link */}
            <img src={p.src} alt={p.alt || `Photo ${i + 1}`} referrerPolicy="no-referrer" className={cn("size-full object-contain", p.uploading && "opacity-70")} />
            {i === 0 ? <span className="absolute top-1 left-1 rounded bg-navy px-1.5 py-0.5 text-[0.6875rem] font-semibold text-white">Cover</span> : null}
            {p.pending ? <span className="absolute inset-x-0 top-auto bottom-8 bg-warning-50/95 px-1 py-0.5 text-center text-[0.6875rem] font-semibold text-ink">From a link</span> : null}
            {p.uploading ? <span className="absolute inset-0 flex items-center justify-center"><IconLoading aria-label="Uploading" className="size-5 animate-spin text-navy" /></span> : (
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-surface/90">
                <Button type="button" size="icon" variant="ghost" className="size-8" disabled={busy || i === 0} aria-label={i === 1 ? `Make photo ${i + 1} the cover` : `Move photo ${i + 1} earlier`} onClick={() => manager.move(p, -1)}>
                  {manager.busyId === p.id ? <IconLoading aria-hidden className="animate-spin" /> : <IconBack aria-hidden />}
                </Button>
                <Button type="button" size="icon" variant="ghost" className="size-8 text-danger" disabled={busy} aria-label={`Remove photo ${i + 1}`} onClick={() => manager.remove(p)}><IconDelete aria-hidden /></Button>
                <Button type="button" size="icon" variant="ghost" className="size-8" disabled={busy || i === photos.length - 1} aria-label={`Move photo ${i + 1} later`} onClick={() => manager.move(p, 1)}><IconNext aria-hidden /></Button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Choose photos from this device (JPEG, PNG or WebP, up to 5 MB each). */
export function UploadButton({ manager, productId }: { manager: PhotoManager; productId?: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={input} id="photo-upload" type="file" accept={Object.keys(PHOTO_TYPES).join(",")} multiple className="sr-only"
        onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; void manager.upload(files); }} />
      <Button type="button" variant="outline" size="sm" disabled={manager.pending || !productId} onClick={() => input.current?.click()} title={productId ? "JPEG, PNG or WebP, up to 5 MB each" : "Enter the name and category first"}>
        {manager.uploading ? <IconLoading aria-hidden className="animate-spin" /> : <IconUpload aria-hidden />}{manager.uploading ? `Uploading ${manager.uploading}…` : "Upload photos"}
      </Button>
    </>
  );
}
