import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";
import { getSupabasePublicEnv } from "./env";

/**
 * Server Supabase client acting as the signed-in visitor (or anon). Always uses the publishable key,
 * so every query is subject to RLS. Returns null when Supabase is not configured (e.g. local tests).
 */
export async function createSupabaseServerClient() {
  // Read cookies first so every caller is rendered per request, even when Supabase is not configured.
  const cookieStore = await cookies();
  const env = getSupabasePublicEnv();
  if (!env) return null;
  return createServerClient<Database>(env.url, env.publishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component: the proxy refreshes the session cookie instead.
        }
      },
    },
  });
}

export type SupabaseServerClient = NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;
