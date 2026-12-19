import { NextResponse } from "next/server";
import { getAdminContext } from "@/server/auth/viewer";

export const dynamic = "force-dynamic";

const cell = (v: string | null) => {
  const s = (v ?? "").replace(/"/g, '""');
  return /^[=+\-@\t\r]/.test(s) ? `"'${s}"` : `"${s}"`; // no spreadsheet formulas
};

/** Admin: subscribed email contacts as CSV (email, name, how they joined, date). */
export async function GET() {
  const ctx = await getAdminContext();
  if (ctx.mode !== "live") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { data, error } = await ctx.supabase.from("marketing_contacts").select("email,name,source,consented_at").not("email", "is", null).is("unsubscribed_at", null).order("consented_at").limit(5000);
  if (error) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  const rows = [["email", "name", "joined_from", "joined_at"].join(","), ...(data ?? []).map((r) => [cell(r.email), cell(r.name), cell(r.source === "newsletter" ? "sign-up" : r.source), cell(r.consented_at)].join(","))];
  return new NextResponse(rows.join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="email-subscribers-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" },
  });
}
