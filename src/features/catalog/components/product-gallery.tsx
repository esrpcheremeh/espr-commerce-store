"use client";
import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Dialog } from "radix-ui";
import { ChevronLeft, ChevronRight, Expand, Minus, Package, Plus, Share2, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { SaveButton } from "@/features/saved/components/save-button";
import type { ProductPhoto } from "../types";
import { photoCredit } from "@/config/photo-credits";
import { categoryTone } from "@/features/marketing/home-art";
import { isIllustration } from "../query";

const SWIPE_PX = 40;

/** Horizontal swipe on touch and pen (mouse drags are left to the browser). */
function useSwipe(onPrev: () => void, onNext: () => void, enabled: boolean) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onPointerDown: (e: ReactPointerEvent) => { if (enabled && e.pointerType !== "mouse") start.current = { x: e.clientX, y: e.clientY }; },
    onPointerUp: (e: ReactPointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const dx = e.clientX - s.x;
      if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(e.clientY - s.y)) (dx > 0 ? onPrev : onNext)();
    },
    onPointerCancel: () => { start.current = null; },
  };
}

function ShareButton({ name, className }: { name: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = window.location.href.split("#")[0]!;
    try {
      if (navigator.share) { await navigator.share({ title: name, url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* cancelled or blocked: nothing to do */ }
  }
  return (
    <>
      <button type="button" onClick={share} aria-label={`Share ${name}`} className={cn("inline-flex size-10 items-center justify-center rounded-full bg-surface/90 text-navy shadow-card hover:bg-navy-50", className)}>
        <Share2 aria-hidden className="size-5" strokeWidth={1.8} />
      </button>
      <span role="status" className={cn("absolute top-14 right-2 rounded-md bg-navy px-2 py-1 text-xs text-white", !copied && "sr-only")}>{copied ? "Link copied" : ""}</span>
    </>
  );
}

/**
 * Product photos: large image with a light 3D tilt on hover (off for reduced motion and touch),
 * uniform thumbnails, swipe, arrow keys, and a full-screen viewer with zoom.
 * Shows only real photos; with none, a neutral "photo coming soon" tile.
 */
export function ProductGallery({ photos, name, slug, badge, categorySlug }: { photos: ProductPhoto[]; name: string; slug: string; badge?: string | null; categorySlug?: string | null }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const many = photos.length > 1;
  const go = useCallback((d: number) => setIndex((i) => (i + d + photos.length) % photos.length), [photos.length]);
  const swipe = useSwipe(() => go(-1), () => go(1), many);
  const frame = useRef<HTMLDivElement>(null);
  const photo = photos[index];
  const illustration = isIllustration(photo?.src);
  const credit = photoCredit(photo?.src);

  // Subtle depth: tilt a few degrees toward the pointer. Mouse only; respects reduced motion.
  function tilt(e: ReactPointerEvent<HTMLDivElement>) {
    const el = frame.current;
    if (!el || e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1200px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) scale(1.015)`;
  }
  const untilt = () => { if (frame.current) frame.current.style.transform = ""; };

  return (
    <div className="min-w-0">
      <div
        className="relative rounded-xl border border-line bg-surface p-2 shadow-card"
        onKeyDown={(e) => { if (many && e.key === "ArrowLeft") go(-1); if (many && e.key === "ArrowRight") go(1); }}
      >
        <div
          ref={frame}
          onPointerMove={tilt}
          onPointerLeave={untilt}
          {...swipe}
          className={cn("relative touch-pan-y", illustration ? "aspect-[4/3]" : "aspect-square", "overflow-hidden rounded-lg transition-transform duration-300 ease-out will-change-transform", categoryTone(categorySlug ?? "", 0))}
        >
          {photo ? (
            <button type="button" onClick={() => setOpen(true)} className="block size-full cursor-zoom-in" aria-label={`View ${many ? `photo ${index + 1} of ${photos.length}` : "photo"} full screen`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- remote host allow-list not configured until storage is approved */}
              <img key={photo.src} src={photo.src} alt={photo.alt} loading="eager" fetchPriority="high" className={cn("size-full animate-[photo-in_220ms_ease-out]", illustration ? "object-cover" : "object-contain p-[6%] drop-shadow-[0_10px_12px_rgb(8_45_85/0.28)]")} draggable={false} />
            </button>
          ) : (
            <div className="flex size-full items-center justify-center" role="img" aria-label={name}>
              <Package aria-hidden className="size-1/5 text-white drop-shadow-sm" strokeWidth={1.5} />
            </div>
          )}
        </div>
        {badge ? <span className="absolute top-4 left-4 rounded-md bg-danger px-2.5 py-1 text-xs font-bold text-white shadow-card">{badge}</span> : null}
        <div className="absolute top-4 right-4 flex flex-col gap-2">
          <SaveButton slug={slug} name={name} className="shadow-card" />
          <ShareButton name={name} />
        </div>
        {photo ? (
          <button type="button" onClick={() => setOpen(true)} aria-label="Open full screen" className="absolute right-4 bottom-4 inline-flex size-10 items-center justify-center rounded-full bg-surface/90 text-navy shadow-card hover:bg-navy-50">
            <Expand aria-hidden className="size-5" strokeWidth={1.8} />
          </button>
        ) : null}
        {many ? (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute top-1/2 left-4 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-navy shadow-card hover:bg-navy-50 md:inline-flex"><ChevronLeft aria-hidden className="size-5" /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute top-1/2 right-4 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full bg-surface/90 text-navy shadow-card hover:bg-navy-50 md:inline-flex"><ChevronRight aria-hidden className="size-5" /></button>
          </>
        ) : null}
      </div>

      {many ? (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" aria-label="Product photos">
          {photos.map((p, i) => (
            <li key={p.src} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1} of ${photos.length}`}
                aria-current={i === index}
                className={cn("block size-16 overflow-hidden rounded-md border-2 bg-canvas transition md:size-20", i === index ? "border-navy" : "border-line opacity-80 hover:opacity-100")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
                <img src={p.src} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {illustration ? (
        <p className="mt-2 text-xs text-muted">Illustration of the ESPR product. The item you receive may look slightly different.</p>
      ) : null}
      {credit ? (
        <p className="mt-2 text-xs text-muted">
          Photo by <a href={credit.profileUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-navy">{credit.name}</a> on{" "}
          <a href={credit.unsplashUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-navy">Unsplash</a>
        </p>
      ) : null}
      <p className="sr-only" aria-live="polite">{many ? `Photo ${index + 1} of ${photos.length}` : ""}</p>

      {photo ? <PhotoViewer open={open} onOpenChange={setOpen} photos={photos} index={index} onIndex={setIndex} name={name} /> : null}
    </div>
  );
}

function PhotoViewer({ open, onOpenChange, photos, index, onIndex, name }: {
  open: boolean; onOpenChange: (o: boolean) => void; photos: ProductPhoto[]; index: number; onIndex: (i: number) => void; name: string;
}) {
  const [zoom, setZoom] = useState(1);
  const [origin, setOrigin] = useState("50% 50%");
  const many = photos.length > 1;
  const go = (d: number) => { setZoom(1); onIndex((index + d + photos.length) % photos.length); };
  const swipe = useSwipe(() => go(-1), () => go(1), many && zoom === 1);
  const last = useRef<number>(0);
  const photo = photos[index]!;

  function point(e: ReactPointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}% ${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`;
  }

  return (
    <Dialog.Root open={open} onOpenChange={(o) => { if (!o) { setZoom(1); setOrigin("50% 50%"); } onOpenChange(o); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-navy" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-50 flex flex-col bg-navy outline-none" onKeyDown={(e) => { if (many && e.key === "ArrowLeft") go(-1); if (many && e.key === "ArrowRight") go(1); }}>
          <div className="flex items-center justify-between gap-2 px-3 py-2 text-white">
            <Dialog.Title className="truncate text-sm font-medium">{name}{many ? ` · ${index + 1} of ${photos.length}` : ""}</Dialog.Title>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setZoom((z) => Math.max(1, z - 1))} disabled={zoom <= 1} aria-label="Zoom out" className="inline-flex size-11 items-center justify-center rounded-md hover:bg-white/10 disabled:opacity-40"><Minus aria-hidden className="size-5" /></button>
              <button type="button" onClick={() => setZoom((z) => Math.min(3, z + 1))} disabled={zoom >= 3} aria-label="Zoom in" className="inline-flex size-11 items-center justify-center rounded-md hover:bg-white/10 disabled:opacity-40"><Plus aria-hidden className="size-5" /></button>
              <Dialog.Close aria-label="Close" className="inline-flex size-11 items-center justify-center rounded-md hover:bg-white/10"><X aria-hidden className="size-6" /></Dialog.Close>
            </div>
          </div>
          <div
            className={cn("relative min-h-0 flex-1 touch-pan-y overflow-hidden", zoom > 1 ? "cursor-zoom-out touch-none" : "cursor-zoom-in")}
            {...swipe}
            onPointerMove={(e) => { if (zoom > 1) setOrigin(point(e)); }}
            onClick={(e) => {
              // Tap or click toggles zoom at that spot; a double tap on touch does the same.
              const now = Date.now();
              if (now - last.current < 250) return;
              last.current = now;
              setOrigin(point(e as unknown as ReactPointerEvent<HTMLDivElement>));
              setZoom((z) => (z > 1 ? 1 : 2.5));
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
            <img key={photo.src} src={photo.src} alt={photo.alt} draggable={false} style={{ transform: `scale(${zoom})`, transformOrigin: origin }} className="mx-auto size-full animate-[photo-in_220ms_ease-out] object-contain transition-transform duration-200" />
            {many ? (
              <>
                <button type="button" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous photo" className="absolute top-1/2 left-2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronLeft aria-hidden className="size-6" /></button>
                <button type="button" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next photo" className="absolute top-1/2 right-2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronRight aria-hidden className="size-6" /></button>
              </>
            ) : null}
          </div>
          <p className="px-3 py-2 text-center text-xs text-white/70">Tap the photo to zoom{many ? ", swipe for more" : ""}.</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
