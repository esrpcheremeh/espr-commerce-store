import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/components/password-reset-forms";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="No problem. Enter your email and we will send you a link to make a new one."
      footer={<Link href="/login" className="font-semibold text-navy hover:underline">Back to sign in</Link>}
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
