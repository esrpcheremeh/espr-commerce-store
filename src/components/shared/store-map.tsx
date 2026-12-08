import { MapPin, Navigation } from "lucide-react";
import { SITE } from "@/config/site";

/** Where we are: an OpenStreetMap view (no key, no tracking cookies) plus directions. Hidden until the market has a published address. */
export function StoreMap() {
  if (!SITE.location || !SITE.address) return null;
  const { lat, lon } = SITE.location;
  const d = 0.008;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lon - d}%2C${lat - d / 1.6}%2C${lon + d}%2C${lat + d / 1.6}&layer=mapnik&marker=${lat}%2C${lon}`;
  return (
    <figure className="overflow-hidden rounded-xl border border-line bg-surface shadow-card">
      <iframe title={`Map showing ${SITE.name}, ${SITE.address}`} src={src} loading="lazy" referrerPolicy="no-referrer" className="block aspect-[4/3] w-full border-0 sm:aspect-[16/9]" />
      <figcaption className="flex flex-wrap items-center justify-between gap-3 p-4">
        <span className="flex items-start gap-2 text-sm"><MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" /><span><strong className="block text-navy">{SITE.legalName}</strong>{SITE.address}</span></span>
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line px-3 text-sm font-semibold text-navy hover:bg-canvas">
          <Navigation aria-hidden className="size-4" /> Get directions
        </a>
      </figcaption>
    </figure>
  );
}
