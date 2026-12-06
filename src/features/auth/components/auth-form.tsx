"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/cn";

const SignIn = z.object({ email: z.email("Enter a valid email address"), password: z.string().min(1, "Enter your password") });
const SignUp = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters").max(72),
});

type Mode = "sign-in" | "sign-up";
type Errors = Partial<Record<"fullName" | "email" | "password", string>>;

/** One login experience for customers and staff; the server routes by verified role. */
export function AuthForm({ next, initialMode = "sign-in" }: { next: string; initialMode?: Mode }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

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
    if (!supabase) {
      setFormError("Sign-in is not available on this deployment.");
      return;
    }
    setPending(true);
    try {
      if (mode === "sign-in") {
        const { email, password } = parsed.data as z.infer<typeof SignIn>;
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace(next);
        router.refresh();
      } else {
        const { email, password, fullName } = parsed.data as z.infer<typeof SignUp>;
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName }, emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(next)}` },
        });
        if (error) throw error;
        if (data.session) {
          router.replace(next);
          router.refresh();
        } else {
          setSentTo(email);
        }
      }
    } catch (err) {
      const msg = (err as { message?: string }).message ?? "";
      setFormError(
        /invalid login/i.test(msg) ? "Email or password is incorrect." :
        /not confirmed/i.test(msg) ? "Please confirm your email address first, using the link we sent you." :
        /already registered/i.test(msg) ? "An account with this email already exists. Sign in instead." :
        /rate limit|too many/i.test(msg) ? "Too many attempts. Please wait a few minutes and try again." :
        "Something went wrong. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  if (sentTo) {
    return (
      <Notice tone="success" role="status" title="Check your email">
        <p className="flex items-start gap-2"><MailCheck aria-hidden className="mt-0.5 size-4 shrink-0" />We sent a confirmation link to <strong>{sentTo}</strong>. Open it on this device to finish creating your account.</p>
      </Notice>
    );
  }

  const tab = (m: Mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => { setMode(m); setErrors({}); setFormError(null); }}
      className={cn("min-h-11 flex-1 rounded-md text-sm font-semibold", mode === m ? "bg-surface text-navy shadow-card" : "text-muted hover:text-navy")}
    >
      {label}
    </button>
  );

  return (
    <div>
      <div role="tablist" aria-label="Account" className="mb-6 flex gap-1 rounded-lg bg-canvas p-1 ring-1 ring-line">
        {tab("sign-in", "Sign in")}
        {tab("sign-up", "Create account")}
      </div>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError ? <Notice tone="danger" role="alert">{formError}</Notice> : null}
        {mode === "sign-up" ? (
          <div>
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" name="fullName" autoComplete="name" aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "fullName-error" : undefined} />
            {errors.fullName ? <FieldError id="fullName-error">{errors.fullName}</FieldError> : null}
          </div>
        ) : null}
        <div>
          <Label htmlFor="email">Email address</Label>
          <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} />
          {errors.email ? <FieldError id="email-error">{errors.email}</FieldError> : null}
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input id="password" name="password" type="password" autoComplete={mode === "sign-in" ? "current-password" : "new-password"} aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : mode === "sign-up" ? "password-hint" : undefined} />
          {errors.password ? <FieldError id="password-error">{errors.password}</FieldError> : mode === "sign-up" ? <FieldHint id="password-hint">At least 8 characters.</FieldHint> : null}
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          {mode === "sign-in" ? "Sign in" : "Create account"}
        </Button>
      </form>
    </div>
  );
}
