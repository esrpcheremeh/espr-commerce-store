import { NextResponse, type NextRequest } from "next/server";
import data from "@/features/delivery/data/us-places.json";
import { suggestPlaces, type PlaceGroup } from "@/features/delivery/us-places";

const groups = data as PlaceGroup[];

/** City, state and ZIP suggestions for the US checkout address (public reference data, cached). */
export function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const q = (p.get("q") ?? "").slice(0, 60);
  const state = (p.get("state") ?? "").slice(0, 2).toUpperCase() || undefined;
  const city = (p.get("city") ?? "").slice(0, 60) || undefined;
  const suggestions = suggestPlaces(groups, q, { state, city, limit: 8 });
  return NextResponse.json({ suggestions }, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
