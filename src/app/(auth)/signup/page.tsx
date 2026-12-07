import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/components/auth-form";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { safeNext } from "@/features/auth/redirect";
import { getViewer } from "@/server/auth/viewer";

export const metadata: Metadata = { title: "Create account" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getViewer()) redirect(next);
  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes a minute. You can also shop without an account."
      footer={<>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-navy hover:underline">Sign in</Link></>}
    >
      <AuthForm mode="sign-up" next={next} />
    </AuthShell>
  );
}
