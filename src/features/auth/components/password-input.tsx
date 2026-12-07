"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";

/** Password field with a show/hide button. */
export function PasswordInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={cn("pr-12", className)} autoCapitalize="none" spellCheck={false} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted hover:text-navy focus-visible:outline-2 focus-visible:outline-navy"
      >
        {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
      </button>
    </div>
  );
}

/** Simple strength hint for new passwords: length plus a mix of letters, numbers and symbols. */
export function passwordStrength(pw: string): 0 | 1 | 2 | 3 {
  if (pw.length < 8) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  if (pw.length >= 12 && kinds >= 3) return 3;
  return kinds >= 2 ? 2 : 1;
}

const LABEL = ["Too short", "Weak", "Good", "Strong"] as const;
const BAR = ["bg-line", "bg-danger", "bg-warning", "bg-success"] as const;

export function PasswordStrength({ value, id }: { value: string; id?: string }) {
  const s = passwordStrength(value);
  return (
    <div id={id} className="mt-1.5" aria-live="polite">
      <div aria-hidden className="flex gap-1">
        {[1, 2, 3].map((n) => <span key={n} className={cn("h-1 flex-1 rounded-full", s >= n ? BAR[s] : "bg-line")} />)}
      </div>
      <p className="mt-1 text-xs text-muted">{value ? `${LABEL[s]}. ` : ""}Use 8 or more characters. A mix of letters and numbers is stronger.</p>
    </div>
  );
}
