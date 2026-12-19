import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getViewer } from "@/server/auth/viewer";

export const metadata: Metadata = { title: "Join the team", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const TOKEN = /^[0-9a-f]{64}$/;

function Problem({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <AuthShell title={title}>
      <Notice tone="info">{children}</Notice>
      <Link href="/" className={`${buttonVariants({ variant: "outline" })} mt-4 w-full`}>Go to the store</Link>
    </AuthShell>
  );
}

/**
 * Admin invite link (/join/<secret>). Signed out: sign in or create an account with the invited
 * email, then come back here. Signed in with that email: the database grants the role and the
 * person goes straight to the dashboard. Every rule is checked again by accept_admin_invite.
 */
export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TOKEN.test(token)) return <Problem title="This invite link is not valid">Check that the whole link was copied, or ask for a new one.</Problem>;
  const here = `/join/${token}`;
  const viewer = await getViewer();

  if (!viewer) {
    const next = encodeURIComponent(here);
    return (
      <AuthShell title="You are invited to the dashboard" subtitle="Use the email address this invite was sent to.">
        <p className="text-sm">New here? Create an account first. You will get an email to confirm it, then you go straight to the dashboard.</p>
        <div className="mt-5 grid gap-3">
          <Link href={`/signup?next=${next}`} className={`${buttonVariants()} w-full`}>Create account</Link>
          <Link href={`/login?next=${next}`} className={`${buttonVariants({ variant: "outline" })} w-full`}>I already have an account</Link>
        </div>
      </AuthShell>
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return <Problem title="Please try again">Joining is not available right now. Please open the link again in a few minutes.</Problem>;
  const accepted = await supabase.rpc("accept_admin_invite", { p_secret: token });
  if (!accepted.error) redirect("/admin");

  const m = accepted.error.message;
  if (m.includes("Wrong account")) {
    const { data } = await supabase.rpc("admin_invite_info", { p_secret: token });
    const invited = data?.[0]?.email;
    return (
      <AuthShell title="Use the invited email" subtitle={invited ? <>This invite is for <strong>{invited}</strong>.</> : undefined}>
        <Notice tone="info">You are signed in as <strong>{viewer.email}</strong>. Log out, then sign in or create an account with the invited email.</Notice>
        <SignOutButton next={here} label="Log out and continue" className={`${buttonVariants()} mt-4 w-full justify-center`} />
      </AuthShell>
    );
  }
  if (m.includes("already used")) return <Problem title="This invite was already used">Each invite link works once. Ask a super admin for a new link if you still need access.</Problem>;
  if (m.includes("withdrawn")) return <Problem title="This invite was withdrawn">Ask a super admin for a new link.</Problem>;
  if (m.includes("expired")) return <Problem title="This invite has expired">Invite links work for 7 days. Ask a super admin for a new link.</Problem>;
  if (m.includes("not found")) return <Problem title="This invite link is not valid">Check that the whole link was copied, or ask for a new one.</Problem>;
  return <Problem title="Please try again">We could not finish joining. Please open the link again in a few minutes.</Problem>;
}
