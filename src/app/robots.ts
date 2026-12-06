import type { MetadataRoute } from "next";

const isProduction = process.env.VERCEL_ENV === "production";

/** Public launch approved 2026-12-06: production is indexable (except private areas); previews never are. */
export default function robots(): MetadataRoute.Robots {
  if (!isProduction) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/api", "/auth", "/cart"] }] };
}
