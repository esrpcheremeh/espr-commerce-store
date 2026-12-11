import { NextResponse, type NextRequest } from "next/server";
import { listProducts } from "@/features/catalog/server/repository";
import { lowestPrice } from "@/features/catalog/types";
import { normaliseQuery } from "@/features/catalog/query";
import type { SearchSuggestions } from "@/features/catalog/search-suggestions";

const LIMIT = 8;

/** As-you-type suggestions: products ranked by `scoreSearch`, plus the categories they belong to. */
export async function GET(request: NextRequest) {
  const q = normaliseQuery(request.nextUrl.searchParams.get("q"));
  if (q.length < 1) return NextResponse.json({ items: [], categories: [], total: 0 } satisfies SearchSuggestions);
  try {
    const page = await listProducts({ q, pageSize: 48 });
    const categories = new Map<string, string>();
    for (const p of page.items) if (p.categorySlug && !categories.has(p.categorySlug)) categories.set(p.categorySlug, p.categoryName);
    const body: SearchSuggestions = {
      items: page.items.slice(0, LIMIT).map((p) => ({ slug: p.slug, name: p.name, categoryName: p.categoryName, categorySlug: p.categorySlug, imageUrl: p.imageUrl, pricePesewas: lowestPrice(p) })),
      categories: [...categories].slice(0, 3).map(([slug, name]) => ({ slug, name })),
      total: page.total,
    };
    return NextResponse.json(body, { headers: { "Cache-Control": "private, max-age=30" } });
  } catch {
    return NextResponse.json({ items: [], categories: [], total: 0, error: "unavailable" }, { status: 503 });
  }
}
