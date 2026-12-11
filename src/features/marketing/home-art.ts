import type { StaticImageData } from "next/image";
import heroEsprUs from "../../../public/home/hero-espr-us.webp";
import tvs from "../../../public/home/category-espr-tvs.webp";
import audio from "../../../public/home/category-espr-audio.webp";
import tvAccessories from "../../../public/home/category-espr-tv-accessories.webp";
import charging from "../../../public/home/category-espr-charging.webp";

/**
 * Home-page artwork for the ESPR line, cut from the owner's approved home-page mockup (2026-12-11);
 * card art is shown at 2x (768x288) for sharp edges on high-density screens.
 * Replace with higher-resolution originals when the owner supplies them. Category cards fall back
 * to the category's own image, then to its icon.
 */
export const HERO_ART_US = heroEsprUs;

const CATEGORY_ART: Record<string, StaticImageData> = {
  "espr-tvs": tvs,
  "espr-audio": audio,
  "espr-tv-accessories": tvAccessories,
  "espr-charging": charging,
};

export function categoryArt(slug: string): StaticImageData | undefined {
  return CATEGORY_ART[slug];
}

/** Card background tones from the approved mockup (utilities in globals.css). */
const TONES = ["card-tone-sky", "card-tone-blue", "card-tone-lavender", "card-tone-ice"] as const;
export type CardTone = (typeof TONES)[number];

const CATEGORY_TONE: Record<string, CardTone> = {
  "espr-tvs": "card-tone-sky",
  "espr-audio": "card-tone-blue",
  "espr-tv-accessories": "card-tone-lavender",
  "espr-charging": "card-tone-ice",
};

/** The category's tone; other categories take the tones in order, so no card is ever plain grey. */
export function categoryTone(slug: string, index: number): CardTone {
  return CATEGORY_TONE[slug] ?? TONES[index % TONES.length] ?? "card-tone-sky";
}
