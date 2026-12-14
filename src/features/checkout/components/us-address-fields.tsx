"use client";
import { FieldError, Input, Label, NativeSelect } from "@/components/ui/input";
import { US_STATES } from "@/config/us-states";
import { isUsStateCode } from "@/config/us-states";
import { normaliseZip, type UsAddress, type UsAddressErrors } from "@/features/delivery/us-address";
import { PlaceCombobox } from "@/features/delivery/components/place-combobox";
import type { PlaceCheck, PlaceSuggestion } from "@/features/delivery/us-places";
import { IconSuccess } from "@/components/ui/icons";

/**
 * US shipping address in the order customers expect, with browser autofill. City and ZIP code
 * suggest as you type (states, cities, ZIP codes); choosing one fills city, state and ZIP. `zipCheck`
 * (usePlaceCheck) confirms the ZIP code belongs to the city and state, or offers the place it belongs to.
 */
export function UsAddressFields({ value, onChange, errors, zipCheck }: { value: UsAddress; onChange: (next: UsAddress) => void; errors: UsAddressErrors; zipCheck?: PlaceCheck | null }) {
  const set = (k: keyof UsAddress) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...value, [k]: e.target.value });
  function pick(s: PlaceSuggestion) {
    if (s.kind === "state") { onChange({ ...value, state: s.state }); return; }
    if (s.kind === "zip") { onChange({ ...value, city: s.city, state: s.state, zip: s.zip }); return; }
    const keepZip = s.zips.includes(normaliseZip(value.zip)?.slice(0, 5) ?? "");
    onChange({ ...value, city: s.city, state: s.state, zip: s.zips.length === 1 ? s.zips[0]! : keepZip ? value.zip : "" });
    if (s.zips.length > 1 && !keepZip) requestAnimationFrame(() => document.getElementById("zip")?.focus());
  }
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
      <div className="sm:col-span-2">
        <Label htmlFor="city">City</Label>
        <PlaceCombobox id="city" value={value.city} onChange={(city) => onChange({ ...value, city })} onPick={pick} context={{ state: isUsStateCode(value.state) ? value.state : undefined }} autoComplete="address-level2" placeholder="Start typing a city or state" maxLength={60} {...invalid("city")} />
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
      <div className="sm:col-span-2">
        <Label htmlFor="zip">ZIP code</Label>
        <PlaceCombobox id="zip" value={value.zip} onChange={(zip) => onChange({ ...value, zip })} onPick={pick} context={value.city && isUsStateCode(value.state) ? { city: value.city, state: value.state } : undefined} onBlur={() => { const z = normaliseZip(value.zip); if (z) onChange({ ...value, zip: z }); }} autoComplete="postal-code" inputMode="numeric" placeholder="10001" maxLength={10} {...invalid("zip")} />
        {errors.zip ? <FieldError id="err-zip">{errors.zip}</FieldError> : null}
      </div>
      {zipCheck?.status === "match" && !errors.zip ? (
        <p role="status" className="flex items-center gap-1 text-xs font-medium text-success sm:col-span-6" data-testid="zip-match"><IconSuccess aria-hidden className="size-3.5" /> ZIP code matches {value.city.trim()}, {value.state}</p>
      ) : zipCheck?.status === "mismatch" ? (
        <p role="alert" className="flex flex-wrap items-center gap-x-2 text-xs font-medium text-danger sm:col-span-6" data-testid="zip-mismatch">
          ZIP code {normaliseZip(value.zip)?.slice(0, 5)} is in {zipCheck.city}, {zipCheck.state}.
          <button type="button" className="min-h-9 font-semibold text-navy underline" onClick={() => onChange({ ...value, city: zipCheck.city, state: zipCheck.state })}>Use {zipCheck.city}, {zipCheck.state}</button>
        </p>
      ) : null}
    </div>
  );
}
