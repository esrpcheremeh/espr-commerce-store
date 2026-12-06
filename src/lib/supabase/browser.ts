"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { getSupabasePublicEnv } from "./env";

let client: ReturnType<typeof createBrowserClient<Database>> | null = null;

/** Browser client for authentication only (publishable key). Data reads go through the server. */
export function getSupabaseBrowserClient() {
  const env = getSupabasePublicEnv();
  if (!env) return null;
  client ??= createBrowserClient<Database>(env.url, env.publishableKey);
  return client;
}
