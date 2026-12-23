"use client";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { IconDelete, IconIncrease, IconSelected } from "@/components/ui/icons";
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

export function KeyFeaturesField({ value, onChange, error }: { value: string[]; onChange: (v: string[]) => void; error?: string }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1.5 flex w-full items-end justify-between text-sm font-medium text-navy">
        <span>Key features <span className="font-normal text-muted">(optional)</span></span>
        <span className="text-xs font-normal text-muted">{value.length} of 8</span>
      </legend>
      {value.length ? (
        <ol className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {value.map((f, i) => (
            <li key={i} className="flex items-center gap-1">
              <div className="relative min-w-0 flex-1">
                <IconSelected aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-success" strokeWidth={2.5} />
                <Input aria-label={`Key feature ${i + 1}`} maxLength={150} value={f} className="h-10 pl-8 text-sm" onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
              </div>
              <Button type="button" size="icon" variant="ghost" aria-label={`Remove key feature ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}><IconDelete aria-hidden /></Button>
            </li>
          ))}
        </ol>
      ) : null}
      {error ? <FieldError id="keyFeatures-error">{error}</FieldError> : value.length ? null : <FieldHint>Short, checked facts, e.g. “Braided 6 ft cable”.</FieldHint>}
      <Button type="button" size="sm" variant="outline" disabled={value.length >= 8} onClick={() => onChange([...value, ""])}><IconIncrease aria-hidden /> Add feature</Button>
    </fieldset>
  );
}
