"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { LoaderCircle, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { authErrorMessage } from "../messages";
import { PasswordInput, PasswordStrength } from "./password-input";

/** Step 1: send a reset link. Always shows the same message, so it never reveals who has an account. */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!z.email().safeParse(email.trim()).success) return setError("Please enter a valid email address");
    setError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return setError("Password reset is not available right now. Please try again later.");
    setPending(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password` });
    setPending(false);
    if (err && /rate limit|too many/i.test(err.message)) return setError(authErrorMessage(err.message));
    setSent(true);
  }

  if (sent) {
    return (
      <Notice tone="success" role="status" title="Check your email">
        <p className="flex items-start gap-2"><MailCheck aria-hidden className="mt-0.5 size-4 shrink-0" />If <strong>{email.trim()}</strong> has an account, we have sent a link to reset your password. It may take a minute. Check your spam folder too.</p>
      </Notice>
    );
  }
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div>
        <Label htmlFor="email">Email address</Label>
        <Input id="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} aria-describedby={error ? "email-error" : undefined} />
        {error ? <FieldError id="email-error">{error}</FieldError> : null}
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? <LoaderCircle aria-hidden className="animate-spin" /> : null}Send reset link</Button>
    </form>
  );
}

/** Step 2 (after opening the email link): choose a new password. */
export function ResetPasswordForm() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setError("Use at least 8 characters");
    if (pw !== confirm) return setError("The two passwords don't match");
    setError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return setError("Password reset is not available right now. Please try again later.");
    setPending(true);
    const { error: err } = await supabase.auth.updateUser({ password: pw });
    setPending(false);
    if (err) {
      if (/session|not authenticated|jwt/i.test(err.message)) return setError("This reset link has expired. Please request a new one.");
      return setError(authErrorMessage(err.message));
    }
    router.replace("/account/orders?password=updated");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {error ? <Notice tone="danger" role="alert">{error}{/expired/.test(error) ? <> <Link href="/forgot-password" className="font-semibold underline">Send a new link</Link></> : null}</Notice> : null}
      <div>
        <Label htmlFor="password">New password</Label>
        <PasswordInput id="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" aria-describedby="password-strength" />
        <PasswordStrength value={pw} id="password-strength" />
      </div>
      <div>
        <Label htmlFor="confirm">Type it again</Label>
        <PasswordInput id="confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? <LoaderCircle aria-hidden className="animate-spin" /> : null}Save new password</Button>
    </form>
  );
}
