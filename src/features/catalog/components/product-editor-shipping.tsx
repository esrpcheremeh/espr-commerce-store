"use client";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { IconDelete, IconIncrease, IconSelected } from "@/components/ui/icons";
import { UNITS } from "../shipping-units";
import type { FieldErrors, ProductDetails, Spec } from "../product-schema";

const MAX_SPECS = 30;

/**
 * Step 4: shipping weight, package size and the specification table. Every value is typed (or
 * imported and then checked) by the admin; blank fields stay blank on the product page.
 */
export function ShippingStep({ details, onChange, errors }: {
  details: ProductDetails; onChange: (patch: Partial<ProductDetails>) => void; errors: FieldErrors;
}) {
  const aria = (k: string) => ({ id: k, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-error` : undefined });
  const msg = (k: string, hint?: string) => errors[k] ? <FieldError id={`${k}-error`}>{errors[k]}</FieldError> : hint ? <FieldHint>{hint}</FieldHint> : null;
  const decimal = (v: string) => v.replace(/[^\d.]/g, "").slice(0, 9);
  const specs = details.specifications;
  const setSpec = (i: number, patch: Partial<Spec>) => onChange({ specifications: specs.map((s, j) => (j === i ? { ...s, ...patch } : s)) });

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
      <section aria-labelledby="ship-h" className="space-y-3">
        <h3 id="ship-h" className="text-sm font-semibold text-navy">Packed for shipping</h3>
        <div>
          <Label htmlFor="weight">Weight ({UNITS.weight})</Label>
          <Input {...aria("weight")} inputMode="decimal" placeholder="e.g. 2.5" value={details.weight} onChange={(e) => onChange({ weight: decimal(e.target.value) })} />
          {msg("weight", "One unit in its box.")}
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-navy">Package size ({UNITS.length})</legend>
          <div className="grid grid-cols-3 gap-2">
            {([["length", "Length"], ["width", "Width"], ["height", "Height"]] as const).map(([k, label]) => (
              <div key={k}>
                <Label htmlFor={k} className="text-xs font-normal text-muted">{label}</Label>
                <Input {...aria(k)} inputMode="decimal" value={details[k]} onChange={(e) => onChange({ [k]: decimal(e.target.value) })} />
              </div>
            ))}
          </div>
          {msg("length") ?? msg("width") ?? msg("height") ?? <FieldHint>Outside of the box. Leave blank if unknown.</FieldHint>}
        </fieldset>
      </section>

      <section aria-labelledby="spec-h" className="min-w-0 space-y-2">
        <div className="flex items-end justify-between gap-2">
          <h3 id="spec-h" className="text-sm font-semibold text-navy">Specifications</h3>
          <span className="text-xs text-muted">{specs.length} of {MAX_SPECS}</span>
        </div>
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
        ) : <p className="text-sm text-muted">None yet. The product page then lists brand, category, options and SKU only.</p>}
        {msg("specifications", "Add only facts you have checked against the product or its maker.")}
        <Button type="button" size="sm" variant="outline" disabled={specs.length >= MAX_SPECS} onClick={() => onChange({ specifications: [...specs, { name: "", value: "" }] })}>
          <IconIncrease aria-hidden /> Add specification
        </Button>
      </section>
    </div>
  );
}

/** Up to 8 short selling points, shown as a checklist above the description. */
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
