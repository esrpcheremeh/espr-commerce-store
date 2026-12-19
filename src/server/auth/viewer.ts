import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, type SupabaseServerClient } from "@/lib/supabase/server";
import { previewFixturesEnabled } from "@/server/config/flags";

export type Role = "owner" | "admin" | "staff" | "customer";

export type Viewer = {
  userId: string;
  email: string | null;
  roles: Role[];
  isAdmin: boolean;
  /** Super admin: may add and remove dashboard users (Admin → Team). */
  isOwner: boolean;
};

/**
 * The verified signed-in user and their server-controlled roles (public.user_roles, readable only
 * for the user's own rows by RLS). Never derived from user_metadata or client state.
 * Admin = owner or admin, matching private.espr_is_admin() used by the database policies.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  // Guest checkout sessions (anonymous sign-in) are not accounts.
  if (error || !data.user || data.user.is_anonymous) return null;
  const { data: roleRows } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
  const roles = (roleRows ?? []).map((r: { role: string }) => r.role as Role);
  return {
    userId: data.user.id,
    email: data.user.email ?? null,
    roles,
    isAdmin: roles.includes("owner") || roles.includes("admin"),
    isOwner: roles.includes("owner"),
  };
});

export async function requireViewer(next: string): Promise<{ viewer: Viewer; supabase: SupabaseServerClient }> {
  const viewer = await getViewer();
  const supabase = await createSupabaseServerClient();
  if (!viewer || !supabase) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { viewer, supabase };
}

export type AdminContext =
  | { mode: "live"; viewer: Viewer; supabase: SupabaseServerClient }
  | { mode: "preview"; viewer: Viewer | null };

/**
 * Admin access. Live business data requires a verified owner/admin; the database enforces the
 * same rule again through RLS (private.espr_is_admin()). On preview deployments only, visitors
 * without an admin role see the workspace populated with labelled sample data and no live
 * records. In production a non-admin is sent to sign in (or to the storefront if signed in).
 */
export const getAdminContext = cache(async (): Promise<AdminContext> => {
  const viewer = await getViewer();
  if (viewer?.isAdmin) {
    const supabase = await createSupabaseServerClient();
    if (supabase) return { mode: "live", viewer, supabase };
  }
  if (previewFixturesEnabled()) return { mode: "preview", viewer };
  if (!viewer) redirect("/login?next=/admin");
  redirect("/?notice=admin-only");
});
