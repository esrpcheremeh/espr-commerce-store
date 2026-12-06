/**
 * Public Supabase configuration. Both values are public by design (publishable key + project URL);
 * access is enforced by RLS and grants. No secret or service-role key is ever read by the app.
 */
export function getSupabasePublicEnv(): { url: string; publishableKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}
