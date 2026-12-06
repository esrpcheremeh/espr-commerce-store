"use client";
import { Heart } from "lucide-react";
import { cn } from "@/lib/cn";
import { useSaved } from "../use-saved";

export function SaveButton({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const { ids, toggle } = useSaved();
  const saved = ids.includes(slug);
  return (
    <button
      type="button"
      onClick={() => toggle(slug)}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from saved items` : `Save ${name}`}
      className={cn("inline-flex size-10 items-center justify-center rounded-full bg-surface/90 text-navy hover:bg-navy-50", className)}
    >
      <Heart aria-hidden className={cn("size-5", saved && "fill-orange text-orange-600")} strokeWidth={1.8} />
    </button>
  );
}
