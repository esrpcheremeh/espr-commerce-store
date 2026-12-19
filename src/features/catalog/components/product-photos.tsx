"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { IconBack, IconDelete, IconLoading, IconNext, IconUpload } from "@/components/ui/icons";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { PHOTO_BUCKET, PHOTO_TYPES, photoPath, photoProblem } from "../photo-upload";
import { addProductPhoto, moveProductPhoto, removeProductPhoto, type PhotoActionResult } from "../admin-actions";

export type AdminPhoto = { id: string; src: string; alt: string; isPrimary: boolean; /** Shown from the chosen file while it uploads. */ uploading?: boolean };

/**
 * Admin: upload, arrange and remove a product's photos (editor step 2). The first photo is the cover.
 * Files go straight to storage from the browser; each one shows at once from the chosen file, then the
 * saved copy replaces it. The list is owned by the editor, so Review shows the same photos straight away.
 */
export function ProductPhotos({ productId, photos, onChange }: { productId: string; photos: AdminPhoto[]; onChange: (update: (photos: AdminPhoto[]) => AdminPhoto[]) => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [result, setResult] = useState<PhotoActionResult | null>(null);
  const uploadingCount = photos.filter((p) => p.uploading).length;

  async function upload(files: File[]) {
    if (input.current) input.current.value = "";
    if (!files.length) return;
    const sb = getSupabaseBrowserClient();
    if (!sb) return setResult({ ok: false, message: "Uploads are unavailable right now." });
    const accepted: { file: File; tempId: string; preview: string }[] = [];
    for (const file of files.slice(0, 8)) {
      const problem = photoProblem(file);
      if (problem) { setResult({ ok: false, message: `${file.name}: ${problem}` }); continue; }
      accepted.push({ file, tempId: `uploading-${crypto.randomUUID()}`, preview: URL.createObjectURL(file) });
    }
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
  const move = (list: AdminPhoto[], id: string, d: -1 | 1) => {
    const next = [...list];
    const from = next.findIndex((p) => p.id === id);
    const to = from + d;
    if (from < 0 || to < 0 || to >= next.length) return list;
    [next[from], next[to]] = [next[to]!, next[from]!];
    return next;
  };

  return (
    <div className="space-y-4 text-sm">
      {photos.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Product photos">
          {photos.map((p, i) => (
            <li key={p.id} className="overflow-hidden rounded-lg border border-line bg-surface">
              <div className="relative aspect-square bg-canvas">
                {/* eslint-disable-next-line @next/next/no-img-element -- photos come from storage or approved hosts */}
                <img src={p.src} alt={p.alt} className={p.uploading ? "size-full object-cover opacity-80" : "size-full object-cover"} />
                {p.uploading ? (
                  <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-navy/80 py-1.5 text-xs font-semibold text-white"><IconLoading aria-hidden className="size-3.5 animate-spin" /> Uploading</span>
                ) : null}
                {i === 0 ? <span className="absolute top-2 left-2 rounded bg-navy px-2 py-0.5 text-xs font-semibold text-white">Cover</span> : null}
              </div>
              <div className="flex items-center gap-1 p-1">
                <Button type="button" size="icon" variant="ghost" disabled={pending || !!p.uploading || i === 0 || !!photos[0]?.uploading} aria-label={i === 1 ? "Make cover photo" : "Move earlier"} title={i === 1 ? "Make cover photo" : "Move earlier"} onClick={() => act(p.id, () => moveProductPhoto(p.id, -1), (l) => move(l, p.id, -1))}>
                  {busyId === p.id ? <IconLoading aria-hidden className="animate-spin" /> : <IconBack aria-hidden />}
                </Button>
                <Button type="button" size="icon" variant="ghost" disabled={pending || !!p.uploading || i === photos.length - 1 || !!photos[i + 1]?.uploading} aria-label="Move later" title="Move later" onClick={() => act(p.id, () => moveProductPhoto(p.id, 1), (l) => move(l, p.id, 1))}>
                  <IconNext aria-hidden />
                </Button>
                <Button type="button" size="icon" variant="ghost" className="ml-auto text-danger" disabled={pending || !!p.uploading} aria-label={`Remove photo ${i + 1}`} title="Remove" onClick={() => act(p.id, () => removeProductPhoto(p.id), (l) => l.filter((x) => x.id !== p.id))}>
                  <IconDelete aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="text-muted">No photos yet. A product needs at least one photo before it can be published.</p>}

      <div>
        <input ref={input} id="photo-upload" type="file" accept={Object.keys(PHOTO_TYPES).join(",")} multiple className="sr-only" onChange={(e) => void upload(Array.from(e.target.files ?? []))} />
        <Button type="button" variant="outline" disabled={pending} onClick={() => input.current?.click()}>
          {uploadingCount ? <IconLoading aria-hidden className="animate-spin" /> : <IconUpload aria-hidden />}{uploadingCount ? `Uploading ${uploadingCount}…` : "Upload photos"}
        </Button>
        <p className="mt-1 text-xs text-muted">JPEG, PNG or WebP, up to 5 MB each. The first photo is the cover on product cards.</p>
      </div>
      <p role="status" aria-live="polite" className={result?.message ? (result.ok ? "font-medium text-success" : "font-medium text-danger") : "sr-only"}>{result?.message ?? ""}</p>
    </div>
  );
}
