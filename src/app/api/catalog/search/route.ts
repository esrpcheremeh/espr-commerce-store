import { NextResponse, type NextRequest } from "next/server";
import { listProducts } from "@/features/catalog/server/repository";
import { lowestPrice } from "@/features/catalog/types";
import { normaliseQuery } from "@/features/catalog/query";

export async function GET(request: NextRequest) {
  const q = normaliseQuery(request.nextUrl.searchParams.get("q"));
  if (q.length < 2) return NextResponse.json({ items: [] });
  try {
    const page = await listProducts({ q, pageSize: 6 });
    return NextResponse.json(
      { items: page.items.map((p) => ({ slug: p.slug, name: p.name, categoryName: p.categoryName, pricePesewas: lowestPrice(p) })), source: page.source },
      { headers: { "Cache-Control": "private, max-age=30" } },
    );
  } catch {
    return NextResponse.json({ items: [], error: "unavailable" }, { status: 503 });
  }
}
