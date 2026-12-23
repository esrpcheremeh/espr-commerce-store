"use client";
import { useState } from "react";
import Link from "next/link";
import { Combobox, filterOptions } from "@/components/ui/combobox";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { IconDelete, IconIncrease } from "@/components/ui/icons";
import { MARKET } from "@/config/market";
import { formatMoney, parseMoneyToMinor } from "@/lib/money/format";
import { discountOf } from "../pricing";
import { optionName } from "../product-codes";
import type { FieldErrors, VariantDraft } from "../product-schema";

/** Step 2: each option's category fields, name and SKU. */
export function VariantsStep(props: Omit<Parameters<typeof PricingStep>[0], "part">) {
  return <PricingStep {...props} part="variants" />;
}

/**
 * Steps 2 and 3 share one list of options: `part` "variants" shows the category fields, name and SKU
 * (and adds or removes options); "pricing" shows price, original price, cost, low-stock alert and stock.
 * Step 3 detail: one row per option with the category's fields, SKU, price, original price, low-stock alert
 * and stock. Stock already held is read-only (it changes only through recorded movements); an option
 * without stock takes an opening quantity, recorded once as a restock.
 */
export function PricingStep({ variants, onChange, onRemove, newVariant, errors, fields, values, part = "pricing" }: {
  variants: VariantDraft[]; onChange: (fn: (vs: VariantDraft[]) => VariantDraft[]) => void; onRemove: (v: VariantDraft) => void;
  newVariant: (index: number, base?: Partial<VariantDraft>) => VariantDraft; errors: (v: VariantDraft) => FieldErrors;
  fields: string[]; values: Record<string, string[]>; part?: "variants" | "pricing";
}) {
  const isVariants = part === "variants";
  // Option names follow the field values until the admin types their own.
  const [namedByHand, setNamedByHand] = useState<Set<string>>(() => new Set(variants.filter((v) => v.name !== optionName(v.attributes, fields)).map((v) => v.key)));
  const patch = (key: string, p: Partial<VariantDraft>) => onChange((vs) => vs.map((v) => (v.key === key ? { ...v, ...p } : v)));
  const setAttr = (v: VariantDraft, field: string, value: string) => {
    const attributes = { ...v.attributes, [field]: value };
    patch(v.key, { attributes, ...(namedByHand.has(v.key) ? {} : { name: optionName(attributes, fields) }) });
  };
  const add = () => {
    const last = variants.at(-1);
    onChange((vs) => [...vs, newVariant(vs.length, last ? { price: last.price, compareAt: last.compareAt, threshold: last.threshold } : undefined)]);
  };

  return (
    <div className="space-y-4">
      <ol className="divide-y divide-line">
        {variants.map((v, i) => {
          const e = errors(v);
          const id = (f: string) => `${v.key}-${f}`;
          const aria = (f: string) => ({ id: id(f), "aria-invalid": !!e[f], "aria-describedby": e[f] ? `${id(f)}-error` : undefined });
          const msg = (f: string, hint?: string) => e[f] ? <FieldError id={`${id(f)}-error`}>{e[f]}</FieldError> : hint ? <FieldHint>{hint}</FieldHint> : null;
          const price = parseMoneyToMinor(v.price);
          const compare = parseMoneyToMinor(v.compareAt);
          const off = price && compare ? discountOf(price.toString(), compare.toString()) : null;
          return (
            <li key={v.key} className={`grid grid-cols-1 gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-2 ${isVariants ? "lg:grid-cols-4" : "lg:grid-cols-5"}`} aria-label={`Option ${i + 1}`}>
              <div className="col-span-full flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-navy">Option {i + 1}{v.name && v.name !== "Default" ? `: ${v.name}` : ""}</h3>
                {isVariants && variants.length > 1 ? <Button type="button" size="sm" variant="ghost" className="text-danger" onClick={() => onRemove(v)}><IconDelete aria-hidden /> Remove</Button> : null}
              </div>
              {isVariants ? (<>
              {fields.map((f) => (
                <div key={f}>
                  <Label htmlFor={id(`attr-${f}`)}>{f}</Label>
                  <Combobox id={id(`attr-${f}`)} value={v.attributes[f] ?? ""} onChange={(val) => setAttr(v, f, val)} items={filterOptions(values[f] ?? [], v.attributes[f] ?? "", (x) => x, 10).filter((x) => x !== v.attributes[f])} onPick={(val) => setAttr(v, f, val)} itemKey={(x) => x} itemLabel={(x) => x} maxLength={60} />
                </div>
              ))}
              <div>
                <Label htmlFor={id("name")}>Option name</Label>
                <Input {...aria("name")} value={v.name} maxLength={80} onChange={(ev) => { setNamedByHand((s) => new Set(s).add(v.key)); patch(v.key, { name: ev.target.value }); }} />
                {msg("name", fields.length ? "Filled from the fields above." : "e.g. Default, 6 ft, Black")}
              </div>
              <div>
                <Label htmlFor={id("sku")}>SKU</Label>
                <Input {...aria("sku")} value={v.sku} maxLength={64} autoCapitalize="characters" onChange={(ev) => patch(v.key, { sku: ev.target.value.toUpperCase() })} />
                {msg("sku", "Created automatically and kept unique.")}
              </div>
              </>) : (<>
              <div>
                <Label htmlFor={id("price")}>Price ({MARKET.currencySymbol})</Label>
                <Input {...aria("price")} inputMode="decimal" placeholder="0.00" value={v.price} onChange={(ev) => patch(v.key, { price: ev.target.value, importedPrice: false })} />
                {v.importedPrice ? (
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs">
                    <span className="font-medium text-ink">Imported price. Check it.</span>
                    <button type="button" className="font-semibold text-navy underline" onClick={() => patch(v.key, { importedPrice: false })}>Confirm price</button>
                  </p>
                ) : msg("price", price ? `Shoppers see ${formatMoney(price)}` : undefined)}
              </div>
              <div>
                <Label htmlFor={id("compareAt")}>Original price <span className="font-normal text-muted">(optional)</span></Label>
                <Input {...aria("compareAt")} inputMode="decimal" placeholder="For a discount" value={v.compareAt} onChange={(ev) => patch(v.key, { compareAt: ev.target.value })} />
                {msg("compareAt", off ? `Shown as ${off.percent}% off` : "Only a real former price.")}
              </div>
              <div>
                <Label htmlFor={id("cost")}>Cost ({MARKET.currencySymbol}) <span className="font-normal text-muted">(optional)</span></Label>
                <Input {...aria("cost")} inputMode="decimal" placeholder="What you pay" value={v.cost ?? ""} onChange={(ev) => patch(v.key, { cost: ev.target.value })} />
                {msg("cost", costHint(v.price, v.cost))}
              </div>
              <div>
                <Label htmlFor={id("threshold")}>Low-stock alert at</Label>
                <Input {...aria("threshold")} inputMode="numeric" value={v.threshold} onChange={(ev) => patch(v.key, { threshold: ev.target.value.replace(/\D/g, "") })} />
                {msg("threshold")}
              </div>
              <div>
                {v.stock > 0 ? (
                  <>
                    <p className="mb-1.5 text-sm font-medium text-navy">In stock</p>
                    <p className="flex h-11 items-center text-base font-semibold">{v.stock}</p>
                    <FieldHint>Change it under <Link href="/admin/inventory" className="underline">Inventory</Link>.</FieldHint>
                  </>
                ) : (
                  <>
                    <Label htmlFor={id("openingStock")}>Opening stock</Label>
                    <Input {...aria("openingStock")} inputMode="numeric" placeholder="0" value={v.openingStock} onChange={(ev) => patch(v.key, { openingStock: ev.target.value.replace(/\D/g, "").slice(0, 5) })} />
                    {msg("openingStock", "Recorded as a restock when you continue.")}
                  </>
                )}
              </div>
              </>)}
            </li>
          );
        })}
      </ol>
      {isVariants ? <Button type="button" variant="outline" onClick={add}><IconIncrease aria-hidden /> Add option</Button> : null}
    </div>
  );
}

/** Margin hint from the admin's own figures; only admins see costs. */
function costHint(price: string, cost: string | undefined): string {
  const p = parseMoneyToMinor(price);
  const c = cost?.trim() ? parseMoneyToMinor(cost) : null;
  if (c === null || c === undefined) return "Admins only; used for profit.";
  if (!p || p <= 0n) return "Only admins see this.";
  const margin = Number(((p - c) * 1000n) / p) / 10;
  return `Profit ${formatMoney((p - c).toString())} each (${margin.toFixed(1)}% margin)`;
}

