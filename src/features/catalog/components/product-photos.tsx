"use client";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { IconBack, IconDelete, IconLoading, IconNext, IconUpload } from "@/components/ui/icons";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { PHOTO_BUCKET, PHOTO_TYPES, photoPath, photoProblem } from "../photo-upload";
import { addProductPhoto, moveProductPhoto, removeProductPhoto, type PhotoActionResult } from "../admin-actions";

export type AdminPhoto = { id: string; src: string; alt: string; isPrimary: boolean };

/** Admin: upload, arrange and remove a product's photos (editor step 2). The first photo is the cover. Files go straight to storage from the browser. */
export function ProductPhotos({ productId, photos }: { productId: string; photos: AdminPhoto[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [result, setResult] = useState<PhotoActionResult | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const sb = getSupabaseBrowserClient();
    if (!sb) return setResult({ ok: false, message: "Uploads are unavailable right now." });
    for (const file of Array.from(files).slice(0, 8)) {
      const problem = photoProblem(file);
      if (problem) { setResult({ ok: false, message: `${file.name}: ${problem}` }); continue; }
      const path = photoPath(productId, file.type);
      const { error } = await sb.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (error) { setResult({ ok: false, message: `${file.name} was not uploaded. Please try again.` }); continue; }
      setResult(await addProductPhoto(productId, path));
    }
    if (input.current) input.current.value = "";
  }

  const act = (id: string, fn: () => Promise<PhotoActionResult>) => {
    setBusyId(id);
    start(async () => { setResult(await fn()); setBusyId(null); });
  };

  return (
    <div className="space-y-4 text-sm">
      {photos.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-label="Product photos">
          {photos.map((p, i) => (
            <li key={p.id} className="overflow-hidden rounded-lg border border-line bg-surface">
              <div className="relative aspect-square bg-canvas">
                {/* eslint-disable-next-line @next/next/no-img-element -- photos come from storage or approved hosts */}
                <img src={p.src} alt={p.alt} className="size-full object-cover" loading="lazy" />
                {i === 0 ? <span className="absolute top-2 left-2 rounded bg-navy px-2 py-0.5 text-xs font-semibold text-white">Cover</span> : null}
              </div>
              <div className="flex items-center gap-1 p-1">
                <Button type="button" size="icon" variant="ghost" disabled={pending || i === 0} aria-label={i === 1 ? "Make cover photo" : "Move earlier"} title={i === 1 ? "Make cover photo" : "Move earlier"} onClick={() => act(p.id, () => moveProductPhoto(p.id, -1))}>
                  {busyId === p.id ? <IconLoading aria-hidden className="animate-spin" /> : <IconBack aria-hidden />}
                </Button>
                <Button type="button" size="icon" variant="ghost" disabled={pending || i === photos.length - 1} aria-label="Move later" title="Move later" onClick={() => act(p.id, () => moveProductPhoto(p.id, 1))}>
                  <IconNext aria-hidden />
                </Button>
                <Button type="button" size="icon" variant="ghost" className="ml-auto text-danger" disabled={pending} aria-label={`Remove photo ${i + 1}`} title="Remove" onClick={() => act(p.id, () => removeProductPhoto(p.id))}>
                  <IconDelete aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="text-muted">No photos yet. A product needs at least one photo before it can be published.</p>}

      <div>
        <input ref={input} id="photo-upload" type="file" accept={Object.keys(PHOTO_TYPES).join(",")} multiple className="sr-only" onChange={(e) => start(() => upload(e.target.files))} />
        <Button type="button" variant="outline" disabled={pending} onClick={() => input.current?.click()}>
          {pending && !busyId ? <IconLoading aria-hidden className="animate-spin" /> : <IconUpload aria-hidden />}Upload photos
        </Button>
        <p className="mt-1 text-xs text-muted">JPEG, PNG or WebP, up to 5 MB each. The first photo is the cover on product cards.</p>
      </div>
      <p role="status" aria-live="polite" className={result?.message ? (result.ok ? "font-medium text-success" : "font-medium text-danger") : "sr-only"}>{result?.message ?? ""}</p>
    </div>
  );
}
