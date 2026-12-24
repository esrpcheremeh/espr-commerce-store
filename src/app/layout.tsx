import type { Metadata, Viewport } from "next";
import { SITE } from "@/config/site";
import { BRAND } from "@/config/brand";
import { MARKET } from "@/config/market";
import { PRE_LAUNCH } from "@/config/launch";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: { default: `${SITE.name} | ${MARKET.titleSuffix}`, template: `%s | ${SITE.shortName}` },
  description: SITE.description,
  applicationName: SITE.name,
  // Public launch approved 2026-12-06: indexed in production only, never on previews.
  // Not before launch (owner 2026-12-24, src/config/launch.ts).
  robots: process.env.VERCEL_ENV === "production" && !PRE_LAUNCH ? { index: true, follow: true } : { index: false, follow: false },
  appleWebApp: { capable: true, title: SITE.shortName, statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: { icon: [{ url: BRAND.icons.favicon, type: BRAND.icons.faviconType }], apple: [{ url: BRAND.icons.apple, sizes: "180x180" }] },
};

export const viewport: Viewport = {
  themeColor: BRAND.themeColor,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={MARKET.lang} data-brand={BRAND.id}>
      <body>{children}</body>
    </html>
  );
}
