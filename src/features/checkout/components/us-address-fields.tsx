"use client";
import { FieldError, Input, Label, NativeSelect } from "@/components/ui/input";
import { US_STATES } from "@/config/us-states";
import { normaliseZip, type UsAddress, type UsAddressErrors } from "@/features/delivery/us-address";

/** US shipping address in the order customers expect, with browser autofill. */
export function UsAddressFields({ value, onChange, errors }: { value: UsAddress; onChange: (next: UsAddress) => void; errors: UsAddressErrors }) {
  const set = (k: keyof UsAddress) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...value, [k]: e.target.value });
  const invalid = (k: keyof UsAddressErrors) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `err-${k}` } : {});
  return (
    <div className="grid gap-4 sm:grid-cols-6">
      <div className="sm:col-span-4">
        <Label htmlFor="line1">Street address</Label>
        <Input id="line1" value={value.line1} onChange={set("line1")} autoComplete="address-line1" placeholder="123 Main St" maxLength={120} {...invalid("line1")} />
        {errors.line1 ? <FieldError id="err-line1">{errors.line1}</FieldError> : null}
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="line2">Apt, suite <span className="font-normal text-muted">(optional)</span></Label>
        <Input id="line2" value={value.line2 ?? ""} onChange={set("line2")} autoComplete="address-line2" placeholder="Apt 4B" maxLength={60} />
      </div>
      <div className="sm:col-span-3">
        <Label htmlFor="city">City</Label>
        <Input id="city" value={value.city} onChange={set("city")} autoComplete="address-level2" maxLength={60} {...invalid("city")} />
        {errors.city ? <FieldError id="err-city">{errors.city}</FieldError> : null}
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="state">State</Label>
        <NativeSelect id="state" value={value.state} onChange={set("state")} autoComplete="address-level1" {...invalid("state")}>
          <option value="">Select</option>
          {US_STATES.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </NativeSelect>
        {errors.state ? <FieldError id="err-state">{errors.state}</FieldError> : null}
      </div>
      <div className="sm:col-span-1">
        <Label htmlFor="zip">ZIP code</Label>
        <Input id="zip" value={value.zip} onChange={set("zip")} onBlur={() => { const z = normaliseZip(value.zip); if (z) onChange({ ...value, zip: z }); }} autoComplete="postal-code" inputMode="numeric" placeholder="10001" maxLength={10} {...invalid("zip")} />
        {errors.zip ? <FieldError id="err-zip">{errors.zip}</FieldError> : null}
      </div>
    </div>
  );
}
