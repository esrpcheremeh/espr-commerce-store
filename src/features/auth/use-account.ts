"use client";
import { useSyncExternalStore } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

/**
 * Display-only account state for the storefront chrome (header, menu, tabs), read in the browser
 * so shop pages can be served pre-rendered from the CDN. It only chooses labels and links:
 * every protected page and every database read is still authorised on the server and by RLS.
 */
export type AccountHint = { signedIn: boolean; isAdmin: boolean };

const SIGNED_OUT: AccountHint = { signedIn: false, isAdmin: false };
let state: AccountHint = SIGNED_OUT;
let started = false;
const listeners = new Set<() => void>();

function set(next: AccountHint) {
  if (next.signedIn === state.signedIn && next.isAdmin === state.isAdmin) return;
  state = next;
  listeners.forEach((l) => l());
}

async function refresh(userId: string | null) {
  if (!userId) return set(SIGNED_OUT);
  set({ signedIn: true, isAdmin: state.isAdmin });
  const supabase = getSupabaseBrowserClient();
  const { data } = (await supabase?.from("user_roles").select("role").eq("user_id", userId)) ?? { data: null };
  const roles = (data ?? []).map((r: { role: string }) => r.role);
  set({ signedIn: true, isAdmin: roles.includes("owner") || roles.includes("admin") });
}

/** Guest checkout sessions (anonymous sign-in) are shown as signed out. */
const accountId = (u?: { id: string; is_anonymous?: boolean } | null) => (u && !u.is_anonymous ? u.id : null);

function start() {
  if (started) return;
  started = true;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  // getSession reads the local cookie (no network); fine for choosing labels.
  void supabase.auth.getSession().then(({ data }) => refresh(accountId(data.session?.user)));
  supabase.auth.onAuthStateChange((_event, session) => void refresh(accountId(session?.user)));
}

function subscribe(l: () => void) {
  start();
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useAccount(): AccountHint {
  return useSyncExternalStore(subscribe, () => state, () => SIGNED_OUT);
}
