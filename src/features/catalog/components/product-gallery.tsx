"use client";
import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Package } from "lucide-react";
import { cn } from "@/lib/cn";
import { SaveButton } from "@/features/saved/components/save-button";
import type { ProductPhoto } from "../types";
import { photoCredit } from "@/config/photo-credits";
import { categoryTone } from "@/features/marketing/home-art";
import { isFullFrame, isIllustration, isRepresentativePhoto } from "../query";
import { ProductPhotoImg } from "./product-photo-img";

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

/**
 * Product photos (DESIGN_SYSTEM.md "Product gallery"): one clean image with a light 3D tilt on hover
 * (off for reduced motion and touch), clickable thumbnails, swipe and arrow keys. Only the wishlist
 * heart (and a real discount badge) sit on the photo: no share, full-screen or zoom controls.
 * With no photo, the category icon on its tone.
 */
export function ProductGallery({ photos, name, slug, badge, categorySlug }: { photos: ProductPhoto[]; name: string; slug: string; badge?: string | null; categorySlug?: string | null }) {
  const [index, setIndex] = useState(0);
  const many = photos.length > 1;
  const go = useCallback((d: number) => setIndex((i) => (i + d + photos.length) % photos.length), [photos.length]);
  const swipe = useSwipe(() => go(-1), () => go(1), many);
  const frame = useRef<HTMLDivElement>(null);
  const photo = photos[index];
  const fullFrame = isFullFrame(photo?.src);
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
    <div className="min-w-0" onKeyDown={(e) => { if (many && e.key === "ArrowLeft") go(-1); if (many && e.key === "ArrowRight") go(1); }}>
      <div className="relative rounded-xl border border-line bg-surface p-2 shadow-card">
        <div
          ref={frame}
          onPointerMove={tilt}
          onPointerLeave={untilt}
          {...swipe}
          className={cn("relative touch-pan-y", fullFrame ? "aspect-[4/3]" : "aspect-square", "overflow-hidden rounded-lg transition-transform duration-300 ease-out will-change-transform", categoryTone(categorySlug ?? "", 0))}
        >
          {photo ? (
            <ProductPhotoImg key={photo.src} src={photo.src} alt={photo.alt} loading="eager" fetchPriority="high" className={cn("size-full animate-[photo-in_220ms_ease-out]", fullFrame ? "object-cover" : "object-contain p-[6%] drop-shadow-[0_10px_12px_rgb(8_45_85/0.28)]")} />
          ) : (
            <div className="flex size-full items-center justify-center" role="img" aria-label={name}>
              <Package aria-hidden className="size-1/5 text-white drop-shadow-sm" strokeWidth={1.5} />
            </div>
          )}
        </div>
        {badge ? <span className="absolute top-4 left-4 rounded-md bg-danger px-2.5 py-1 text-xs font-bold text-white shadow-card">{badge}</span> : null}
        <SaveButton slug={slug} name={name} className="absolute top-4 right-4 shadow-card" />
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
                <ProductPhotoImg src={p.src} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {isIllustration(photo?.src) ? (
        <p className="mt-2 text-xs text-muted">Illustration of the ESPR product. The item you receive may look slightly different.</p>
      ) : isRepresentativePhoto(photo?.src) ? (
        <p className="mt-2 text-xs text-muted">Representative photo of this type of product. The ESPR item you receive will look different.</p>
      ) : null}
      {credit ? (
        <p className="mt-2 text-xs text-muted">
          Photo by <a href={credit.profileUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-navy">{credit.name}</a> on{" "}
          <a href={credit.unsplashUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-navy">Unsplash</a>
        </p>
      ) : null}
      <p className="sr-only" aria-live="polite">{many ? `Photo ${index + 1} of ${photos.length}` : ""}</p>

    </div>
  );
}
