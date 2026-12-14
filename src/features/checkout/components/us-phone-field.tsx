"use client";
import { IconSuccess } from "@/components/ui/icons";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { formatUsPhoneInput, usPhoneError, usPhoneProblem } from "@/lib/phone";

/**
 * US phone number: fixed +1 (US numbers only), formatted as it is typed, with "Valid US number" once
 * it passes the numbering-plan checks. That is all the label claims: whether the line is connected is
 * only known after a message is delivered (HUG_CHOICE_DESIGN_CONSTITUTION.md section 14).
 */
export function UsPhoneField({ value, onChange, error, hint = "For delivery updates." }: { value: string; onChange: (v: string) => void; error?: string; hint?: string }) {
  const digits = value.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  const valid = !usPhoneProblem(value);
  // A complete number that can't be right is flagged as soon as it is typed.
  const live = !error && digits.length === 10 && !valid ? usPhoneError(value) : null;
  const message = error ?? live;
  return (
    <div>
      <Label htmlFor="phone">Phone number</Label>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center gap-1 border-r border-line pr-2 pl-3 text-sm text-ink">
          <span aria-hidden>🇺🇸</span> +1<span className="sr-only">United States</span>
        </span>
        <Input
          id="phone" type="tel" inputMode="tel" value={value}
          onChange={(e) => onChange(formatUsPhoneInput(e.target.value))}
          autoComplete="tel-national" placeholder="(212) 555-1234" className="pl-[4.5rem]" maxLength={16}
          aria-invalid={message ? true : undefined} aria-describedby={message ? "err-phone" : "phone-status"}
        />
      </div>
      {message ? <FieldError id="err-phone">{message}</FieldError>
        : valid ? <p id="phone-status" role="status" className="mt-1 flex items-center gap-1 text-xs font-medium text-success" data-testid="phone-valid"><IconSuccess aria-hidden className="size-3.5" /> Valid US number</p>
        : <FieldHint id="phone-status">{hint}</FieldHint>}
    </div>
  );
}
