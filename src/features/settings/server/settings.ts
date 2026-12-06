import "server-only";
import type { AdminContext } from "@/server/auth/viewer";

export type SettingRow = { key: string; value: string; description: string | null; isPublic: boolean; updatedAt: string | null };

/** store_settings (admin RLS). Read-only in Phase 1; the table must never hold credentials. */
export async function listSettings(ctx: AdminContext): Promise<SettingRow[]> {
  if (ctx.mode === "preview") return [];
  const { data, error } = await ctx.supabase.from("store_settings").select("key,value,description,is_public,updated_at").order("key");
  if (error) throw new Error("Settings are temporarily unavailable.");
  return (data ?? []).map((s) => ({ key: s.key, value: JSON.stringify(s.value), description: s.description, isPublic: s.is_public, updatedAt: s.updated_at }));
}
