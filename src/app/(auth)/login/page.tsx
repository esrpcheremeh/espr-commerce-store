import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandMark } from "@/components/layout/brand-mark";
import { Notice } from "@/components/ui/notice";
import { AuthForm } from "@/features/auth/components/auth-form";
import { safeNext } from "@/features/auth/redirect";
import { getViewer } from "@/server/auth/viewer";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; mode?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getViewer()) redirect(next);
  return (
    <main id="main" className="flex min-h-dvh flex-col bg-canvas">
      <div className="container-page flex h-16 items-center"><BrandMark priority /></div>
      <div className="container-page flex flex-1 items-start justify-center py-6 md:items-center">
        <div className="w-full max-w-md rounded-lg border border-line bg-surface p-5 shadow-card md:p-8">
          <h1 className="mb-1 text-2xl font-bold">Welcome</h1>
          <p className="mb-6 text-sm text-muted">Sign in to track orders, or create an account to shop faster.</p>
          {sp.error ? <Notice tone="danger" role="alert" className="mb-4">That sign-in link is invalid or has expired. Please sign in or request a new link.</Notice> : null}
          <AuthForm next={next} initialMode={sp.mode === "sign-up" ? "sign-up" : "sign-in"} />
          <p className="mt-6 text-center text-sm text-muted"><Link href="/" className="font-semibold text-navy hover:underline">Continue shopping</Link></p>
        </div>
      </div>
    </main>
  );
}
