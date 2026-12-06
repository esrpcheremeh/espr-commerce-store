import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { formatAccraDate } from "@/lib/time/format";
import { getMyProfile } from "@/features/customers/server/profile";
import { requireViewer } from "@/server/auth/viewer";

export const metadata: Metadata = { title: "My profile" };

export default async function ProfilePage() {
  const { supabase, viewer } = await requireViewer("/account/profile");
  const profile = await getMyProfile(supabase, viewer.userId);
  const rows: [string, string][] = [
    ["Full name", profile?.full_name || "Not provided"],
    ["Email", viewer.email ?? "Not provided"],
    ["Phone", profile?.phone || "Not provided"],
    ["Member since", profile?.created_at ? formatAccraDate(profile.created_at) : "—"],
  ];
  return (
    <Card className="max-w-xl">
      <CardContent className="pt-4 md:pt-5">
        <dl className="divide-y divide-line text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:justify-between"><dt className="text-muted">{k}</dt><dd className="font-medium text-ink">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-muted">Editing your details will be available with checkout.</p>
      </CardContent>
    </Card>
  );
}
