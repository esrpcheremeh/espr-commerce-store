import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { ResetPasswordForm } from "@/features/auth/components/password-reset-forms";
import { getViewer } from "@/server/auth/viewer";

export const metadata: Metadata = { title: "Choose a new password" };

/** Reached from the reset email (via /auth/confirm, which signs the person in for this step). */
export default async function ResetPasswordPage() {
  const viewer = await getViewer();
  return (
    <AuthShell title="Choose a new password" subtitle={viewer ? "Make it one you don't use anywhere else." : undefined}>
      {viewer ? <ResetPasswordForm /> : (
        <div className="space-y-4 text-sm">
          <p>This page opens from the link in your password reset email. The link may have expired.</p>
          <Button asChild className="w-full"><Link href="/forgot-password">Send me a new link</Link></Button>
        </div>
      )}
    </AuthShell>
  );
}
