import type { MetadataRoute } from "next";
import { PRE_LAUNCH } from "@/config/launch";

// Not listed by search engines before launch (owner 2026-12-24, src/config/launch.ts).
const isProduction = process.env.VERCEL_ENV === "production" && !PRE_LAUNCH;

/** Public launch approved 2026-12-06: production is indexable (except private areas); previews never are. */
export default function robots(): MetadataRoute.Robots {
  if (!isProduction) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/api", "/auth", "/cart"] }] };
}
