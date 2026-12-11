"use client";
import type { ImgHTMLAttributes, SyntheticEvent } from "react";
import { cn } from "@/lib/cn";

const block = (e: SyntheticEvent) => e.preventDefault();

/**
 * Every storefront product image (DESIGN_SYSTEM.md "Product gallery"): no dragging, no right-click
 * menu and no long-press save callout where the browser supports blocking them. This deters casual
 * copying only; images are still public files.
 */
export function ProductPhotoImg({ className, alt, ...props }: ImgHTMLAttributes<HTMLImageElement> & { alt: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- remote image optimisation not configured until storage is approved
    <img
      {...props}
      alt={alt}
      draggable={false}
      onDragStart={block}
      onContextMenu={block}
      className={cn("select-none [-webkit-touch-callout:none] [-webkit-user-drag:none]", className)}
    />
  );
}
