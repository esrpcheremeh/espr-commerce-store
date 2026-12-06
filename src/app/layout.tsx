import type { Metadata, Viewport } from "next";
import { SITE } from "@/config/site";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: { default: `${SITE.name} | Shop online in Ghana`, template: `%s | ${SITE.shortName}` },
  description: SITE.description,
  applicationName: SITE.name,
  // Not indexed until launch is approved.
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: SITE.shortName, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#082d55",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GH">
      <body>{children}</body>
    </html>
  );
}
