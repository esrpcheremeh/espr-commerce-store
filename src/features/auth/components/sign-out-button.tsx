"use client";
import { useFormStatus } from "react-dom";
import { LoaderCircle, LogOut } from "lucide-react";
import { signOut } from "../actions";
import { cn } from "@/lib/cn";

function Submit({ className, label }: { className?: string; label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cn("inline-flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium disabled:opacity-60", className)}>
      {pending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <LogOut aria-hidden className="size-4" />} {label}
    </button>
  );
}

export function SignOutButton({ className, label = "Log out", next }: { className?: string; label?: string; next?: string }) {
  return (
    <form action={signOut}>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <Submit className={className} label={label} />
    </form>
  );
}
