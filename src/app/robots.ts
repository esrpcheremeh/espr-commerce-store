import type { MetadataRoute } from "next";

/** Disallow indexing until a public launch is approved. */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
