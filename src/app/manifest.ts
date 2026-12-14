import type { MetadataRoute } from "next";
import { SITE } from "@/config/site";
import { BRAND } from "@/config/brand";
import { colorsFor } from "@/config/design-tokens";
import { MARKET } from "@/config/market";

/** PWA manifest (installable shell). Offline caching/service worker is a later, approved step. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name,
    short_name: SITE.shortName,
    description: SITE.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: colorsFor(BRAND.id).surface,
    theme_color: BRAND.themeColor,
    lang: MARKET.lang,
    icons: [
      { src: BRAND.icons.pwa192, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: BRAND.icons.pwa512, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: BRAND.icons.maskable512, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
