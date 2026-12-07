import type { NextRequest } from "next/server";
import { refreshSession } from "@/lib/supabase/session";

export async function proxy(request: NextRequest) {
  return refreshSession(request);
}

export const config = {
  // Only where the server reads the signed-in user. Shop pages are pre-rendered and public, so
  // they skip this (it costs a round trip to Supabase Auth on every request).
  matcher: ["/account/:path*", "/admin/:path*", "/login", "/signup", "/reset-password", "/auth/:path*"],
};
