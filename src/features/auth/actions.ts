"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeNext } from "./redirect";

/** Signs out, then returns to the form's optional same-site `next` path (home by default). */
export async function signOut(form?: FormData) {
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  revalidatePath("/", "layout");
  const next = form?.get("next");
  redirect(safeNext(typeof next === "string" ? next : null, "/"));
}
