import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getVariantsByIds } from "@/features/catalog/server/repository";

const Body = z.object({ ids: z.array(z.string().min(1).max(64)).max(100) });

/** Current server price and stock for cart lines (read-only revalidation). */
export async function POST(request: NextRequest) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  try {
    return NextResponse.json(await getVariantsByIds(parsed.data.ids), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
