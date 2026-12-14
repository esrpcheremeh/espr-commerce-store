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

const SignIn = z.object({ email: z.email("Please enter a valid email address"), password: z.string().min(1, "Please enter your password") });
const SignUp = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(80),
  email: z.email("Please enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters").max(72),
});

export type AuthMode = "sign-in" | "sign-up";
type Errors = Partial<Record<"fullName" | "email" | "password", string>>;

/** Sign in or create an account (customers and staff alike; the server routes by verified role). */
export function AuthForm({ mode, next }: { mode: AuthMode; next: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [password, setPassword] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setFormError(null);
    const raw = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = (mode === "sign-in" ? SignIn : SignUp).safeParse(raw);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])) as Errors);
      return;
    }
    setErrors({});
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return setFormError("Signing in is not available right now. Please try again later.");
    setPending(true);
    try {
      if (mode === "sign-in") {
        const { email, password: pw } = parsed.data as z.infer<typeof SignIn>;
        const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
        if (error) throw error;
        router.replace(next);
        router.refresh();
      } else {
        const { email, password: pw, fullName } = parsed.data as z.infer<typeof SignUp>;
        const { data, error } = await supabase.auth.signUp({
          email,
          password: pw,
          options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(next)}` },
        });
        if (error) throw error;
        if (data.session) {
          router.replace(next);
          router.refresh();
        } else setSentTo(email);
      }
    } catch (err) {
      setFormError(authErrorMessage((err as { message?: string }).message));
    } finally {
      setPending(false);
    }
  }

  if (sentTo) {
    return (
      <Notice tone="success" role="status" title="Check your email">
        <p className="flex items-start gap-2"><MailCheck aria-hidden className="mt-0.5 size-4 shrink-0" />We sent a link to <strong>{sentTo}</strong>. Open it to finish creating your account.</p>
      </Notice>
    );
  }

  const field = (k: keyof Errors) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-error` : undefined });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {formError ? <Notice tone="danger" role="alert">{formError}</Notice> : null}
      {mode === "sign-up" ? (
        <div>
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" name="fullName" autoComplete="name" placeholder="e.g. Ama Mensah" {...field("fullName")} />
          {errors.fullName ? <FieldError id="fullName-error">{errors.fullName}</FieldError> : null}
        </div>
      ) : null}
      <div>
        <Label htmlFor="email">Email address</Label>
        <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" {...field("email")} />
        {errors.email ? <FieldError id="email-error">{errors.email}</FieldError> : null}
      </div>
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor="password">Password</Label>
          {mode === "sign-in" ? <Link href="/forgot-password" className="text-sm font-semibold text-accent-700 hover:underline">Forgot password?</Link> : null}
        </div>
        <PasswordInput
          id="password" name="password" value={password} onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "password-error" : mode === "sign-up" ? "password-strength" : undefined}
        />
        {errors.password ? <FieldError id="password-error">{errors.password}</FieldError> : null}
        {mode === "sign-up" ? <PasswordStrength value={password} id="password-strength" /> : null}
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? <LoaderCircle aria-hidden className="animate-spin" /> : null}
        {mode === "sign-in" ? "Sign in" : "Create account"}
      </Button>
      {mode === "sign-up" ? (
        <p className="text-center text-xs text-muted">By creating an account you agree to our <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>
      ) : null}
    </form>
  );
}
