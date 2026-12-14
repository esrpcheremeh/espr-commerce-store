import { NextResponse, type NextRequest } from "next/server";
import data from "@/features/delivery/data/us-places.json";
import { checkPlace, type PlaceGroup } from "@/features/delivery/us-places";

const groups = data as PlaceGroup[];

/** Whether a ZIP code belongs to the city and state typed at checkout (public reference data, cached). */
export function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const result = checkPlace(groups, {
    city: (p.get("city") ?? "").slice(0, 60),
    state: (p.get("state") ?? "").slice(0, 2).toUpperCase(),
    zip: (p.get("zip") ?? "").slice(0, 10),
  });
  return NextResponse.json(result, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
