"use server";
import { z } from "zod";
import { getAdminContext } from "@/server/auth/viewer";
import { searchAdmin, type SearchHit } from "./server/admin-search";

const Query = z.string().trim().max(80);

/** Ctrl+K search. getAdminContext sends anyone who is not an admin away; RLS applies again in the database. */
export type AdminSearchResult = { hits: SearchHit[]; failed: boolean };

export async function adminSearch(input: unknown): Promise<AdminSearchResult> {
  const parsed = Query.safeParse(input);
  if (!parsed.success || !parsed.data) return { hits: [], failed: false };
  const ctx = await getAdminContext();
  try {
    return { hits: await searchAdmin(ctx, parsed.data), failed: false };
  } catch {
    return { hits: [], failed: true };
  }
}
