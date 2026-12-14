import "server-only";
import { createSupabaseServerClient, type SupabaseServerClient } from "@/lib/supabase/server";

/** The signed-in (or guest) customer making this request, verified with Supabase Auth, and their own database session. */
export async function routeUser(): Promise<{ userId: string; userDb: SupabaseServerClient } | null> {
  const userDb = await createSupabaseServerClient();
  if (!userDb) return null;
  const { data } = await userDb.auth.getUser();
  return data.user ? { userId: data.user.id, userDb } : null;
}
