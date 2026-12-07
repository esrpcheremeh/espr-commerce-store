import { NextResponse, type NextRequest } from "next/server";
import { getProductsBySlugs } from "@/features/catalog/server/repository";

const SLUG = /^[a-z0-9-]{1,120}$/;

/** Published products by slug (public catalogue data), for "Recently viewed". */
export async function GET(request: NextRequest) {
  const slugs = (request.nextUrl.searchParams.get("slugs") ?? "").split(",").filter((s) => SLUG.test(s)).slice(0, 12);
  if (!slugs.length) return NextResponse.json({ items: [] });
  try {
    return NextResponse.json({ items: await getProductsBySlugs(slugs) }, { headers: { "Cache-Control": "public, max-age=60" } });
  } catch {
    return NextResponse.json({ items: [], error: "unavailable" }, { status: 503 });
  }
}
