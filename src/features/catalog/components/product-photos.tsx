"use client";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IconDelete, IconLoading, IconSuccess, IconUpload } from "@/components/ui/icons";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { PHOTO_BUCKET, PHOTO_TYPES, photoPath, photoProblem } from "../photo-upload";
import { addProductPhoto, removeProductPhoto, setMainPhoto, type PhotoActionResult } from "../admin-actions";

export type AdminPhoto = { id: string; src: string; alt: string; isPrimary: boolean };

/** Admin: upload, order and remove a product's photos. Files go straight to storage from the browser. */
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
    <Card>
      <CardHeader><CardTitle>Photos</CardTitle></CardHeader>
      <CardContent className="space-y-4 text-sm">
        {photos.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Product photos">
            {photos.map((p) => (
              <li key={p.id} className="overflow-hidden rounded-lg border border-line bg-surface">
                <div className="relative aspect-square bg-canvas">
                  {/* eslint-disable-next-line @next/next/no-img-element -- photos come from storage or approved hosts */}
                  <img src={p.src} alt={p.alt} className="size-full object-cover" loading="lazy" />
                  {p.isPrimary ? <span className="absolute top-2 left-2 rounded bg-navy px-2 py-0.5 text-xs font-semibold text-white">Main photo</span> : null}
                </div>
                <div className="flex flex-wrap gap-1 p-2">
                  {!p.isPrimary ? (
                    <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => act(p.id, () => setMainPhoto(p.id))}>
                      {busyId === p.id ? <IconLoading aria-hidden className="animate-spin" /> : <IconSuccess aria-hidden />}Make main
                    </Button>
                  ) : null}
                  <Button type="button" size="sm" variant="ghost" disabled={pending} aria-label={`Remove photo ${p.alt}`} onClick={() => act(p.id, () => removeProductPhoto(p.id))}>
                    <IconDelete aria-hidden />Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted">No photos yet. A product needs at least one photo before it can be shown in the store.</p>}

        <div>
          <input ref={input} id="photo-upload" type="file" accept={Object.keys(PHOTO_TYPES).join(",")} multiple className="sr-only" onChange={(e) => start(() => upload(e.target.files))} />
          <Button type="button" variant="outline" disabled={pending} onClick={() => input.current?.click()}>
            {pending && !busyId ? <IconLoading aria-hidden className="animate-spin" /> : <IconUpload aria-hidden />}Upload photos
          </Button>
          <p className="mt-1 text-xs text-muted">JPEG, PNG or WebP, up to 5 MB each. Square photos on a plain background look best.</p>
        </div>
        <p role="status" aria-live="polite" className={result ? (result.ok ? "font-medium text-success" : "font-medium text-danger") : "sr-only"}>{result?.message ?? ""}</p>
      </CardContent>
    </Card>
  );
}
