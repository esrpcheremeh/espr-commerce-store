import "server-only";
import type { SupabaseServerClient } from "@/lib/supabase/server";

export async function getMyProfile(supabase: SupabaseServerClient, userId: string) {
  const { data } = await supabase.from("profiles").select("full_name,phone,created_at").eq("id", userId).maybeSingle();
  return data;
}

export async function listMyAddresses(supabase: SupabaseServerClient) {
  const { data, error } = await supabase
    .from("customer_addresses")
    .select("id,recipient_name,phone,region,city,address_line,digital_address,is_default")
    .order("is_default", { ascending: false })
    .limit(20);
  if (error) throw new Error("Your addresses are temporarily unavailable.");
  return data ?? [];
}
