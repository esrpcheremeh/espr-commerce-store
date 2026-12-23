"use client";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { IconDelete, IconIncrease } from "@/components/ui/icons";
import { UNITS } from "../shipping-units";
import type { FieldErrors, ProductDetails, Spec } from "../product-schema";

const MAX_SPECS = 30;

type Patch = (patch: Partial<ProductDetails>) => void;
const decimal = (v: string) => v.replace(/[^\d.]/g, "").slice(0, 9);

/** Packed weight and box size, all optional (blank stays blank on the product page). */
export function ShippingFields({ details, onChange, errors }: { details: ProductDetails; onChange: Patch; errors: FieldErrors }) {
  const aria = (k: string) => ({ id: k, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-error` : undefined });
  const msg = (k: string) => errors[k] ? <FieldError id={`${k}-error`}>{errors[k]}</FieldError> : null;
  return (
    <>
      <div>
        <Label htmlFor="weight">Weight ({UNITS.weight})</Label>
        <Input {...aria("weight")} inputMode="decimal" placeholder="Packed, e.g. 2.5" value={details.weight} onChange={(e) => onChange({ weight: decimal(e.target.value) })} />
        {msg("weight")}
      </div>
      <fieldset className="col-span-2 sm:col-span-3">
        <legend className="mb-1.5 text-sm font-medium text-navy">Box size ({UNITS.length})</legend>
        <div className="grid grid-cols-3 gap-2">
          {([["length", "Length"], ["width", "Width"], ["height", "Height"]] as const).map(([k, label]) => (
            <Input key={k} {...aria(k)} aria-label={label} placeholder={label} inputMode="decimal" value={details[k]} onChange={(e) => onChange({ [k]: decimal(e.target.value) })} />
          ))}
        </div>
        {msg("length") ?? msg("width") ?? msg("height")}
      </fieldset>
    </>
  );
}

/** Specification table: only facts typed by the admin, or imported and then checked. */
export function SpecificationsField({ details, onChange, errors }: { details: ProductDetails; onChange: Patch; errors: FieldErrors }) {
  const specs = details.specifications;
  const setSpec = (i: number, patch: Partial<Spec>) => onChange({ specifications: specs.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  return (
    <section aria-labelledby="spec-h" className="min-w-0 space-y-2">
      <h4 id="spec-h" className="text-sm font-semibold text-navy">Specifications</h4>
      {specs.length ? (
        <ol className="space-y-2">
          {specs.map((s, i) => (
            <li key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] items-center gap-2">
              <Input aria-label={`Specification ${i + 1} name`} placeholder="e.g. Screen size" maxLength={60} value={s.name} onChange={(e) => setSpec(i, { name: e.target.value })} />
              <Input aria-label={`Specification ${i + 1} value`} placeholder="e.g. 55 in" maxLength={200} value={s.value} onChange={(e) => setSpec(i, { value: e.target.value })} />
              <Button type="button" size="icon" variant="ghost" aria-label={`Remove specification ${i + 1}`} onClick={() => onChange({ specifications: specs.filter((_, j) => j !== i) })}><IconDelete aria-hidden /></Button>
            </li>
          ))}
        </ol>
      ) : null}
      {errors.specifications ? <FieldError id="specifications-error">{errors.specifications}</FieldError> : null}
      <Button type="button" size="sm" variant="outline" disabled={specs.length >= MAX_SPECS} onClick={() => onChange({ specifications: [...specs, { name: "", value: "" }] })}>
        <IconIncrease aria-hidden /> Add specification
      </Button>
    </section>
  );
}
