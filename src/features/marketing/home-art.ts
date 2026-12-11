import type { StaticImageData } from "next/image";
import heroEsprUs from "../../../public/home/hero-espr-us.webp";
import tvs from "../../../public/home/category-espr-tvs.webp";
import audio from "../../../public/home/category-espr-audio.webp";
import tvAccessories from "../../../public/home/category-espr-tv-accessories.webp";
import charging from "../../../public/home/category-espr-charging.webp";

/**
 * Home-page artwork for the ESPR line, cut from the owner's approved home-page mockup (2026-12-11).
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
