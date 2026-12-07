import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Notice } from "@/components/ui/notice";
import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { safeNext } from "@/features/auth/redirect";
import { getViewer } from "@/server/auth/viewer";
import { SITE } from "@/config/site";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (sp.mode === "sign-up") redirect(`/signup?next=${encodeURIComponent(next)}`);
  if (await getViewer()) redirect(next);
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to see your orders and check out faster."
      footer={<>New to {SITE.shortName}? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-semibold text-navy hover:underline">Create an account</Link><span className="mx-2" aria-hidden>·</span><Link href="/" className="font-semibold text-navy hover:underline">Continue shopping</Link></>}
    >
      {sp.error ? <Notice tone="danger" role="alert" className="mb-4">That link has expired or was already used. Please sign in, or ask for a new link.</Notice> : null}
      <AuthForm mode="sign-in" next={next} />
    </AuthShell>
  );
}
