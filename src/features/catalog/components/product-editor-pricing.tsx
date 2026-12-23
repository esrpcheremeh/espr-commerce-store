"use client";
import { useState } from "react";
import { Combobox, filterOptions } from "@/components/ui/combobox";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Input, Label } from "@/components/ui/input";
import { IconDelete, IconIncrease } from "@/components/ui/icons";
import { MARKET } from "@/config/market";
import { formatMoney, parseMoneyToMinor } from "@/lib/money/format";
import { discountOf } from "../pricing";
import { optionName } from "../product-codes";
import type { FieldErrors, VariantDraft } from "../product-schema";
import { Req } from "./product-editor-details";

type PatchOption = (key: string, p: Partial<VariantDraft>) => void;
let countSeq = 0;
const countKey = () => `c${Date.now().toString(36)}${(countSeq++).toString(36)}`;

function field(v: VariantDraft, e: FieldErrors, f: string, prefix: string) {
  const id = `${prefix}${f}`;
  return {
    id,
    aria: { id, "aria-invalid": !!e[f], "aria-describedby": e[f] ? `${id}-error` : undefined },
    msg: (hint?: React.ReactNode) => e[f] ? <FieldError id={`${id}-error`}>{e[f]}</FieldError> : hint ? <FieldHint>{hint}</FieldHint> : null,
  };
}

/** Selling price, with the check an imported price needs before it can be saved. */
export function PriceField({ v, e, patch, prefix = "", label = `Selling price (${MARKET.currencySymbol})` }: { v: VariantDraft; e: FieldErrors; patch: PatchOption; prefix?: string; label?: string }) {
  const f = field(v, e, "price", prefix);
  return (
    <div>
      <Label htmlFor={f.id}>{label} <Req /></Label>
      <Input {...f.aria} inputMode="decimal" placeholder="0.00" value={v.price} onChange={(ev) => patch(v.key, { price: ev.target.value, importedPrice: false })} />
      {v.importedPrice ? (
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs">
          <span className="font-medium text-ink">Price from the source. Check it.</span>
          <button type="button" className="font-semibold text-navy underline" onClick={() => patch(v.key, { importedPrice: false })}>Confirm price</button>
        </p>
      ) : f.msg()}
    </div>
  );
}

/**
 * Stock on hand, counted by the admin. A change is recorded as an inventory movement (with its reason)
 * when the admin reviews or saves; until then it is only typed here. Never filled in automatically.
 */
export function StockField({ v, e, patch, prefix = "", label = "Stock quantity" }: { v: VariantDraft; e: FieldErrors; patch: PatchOption; prefix?: string; label?: string }) {
  const f = field(v, e, "stockCount", prefix);
  const value = v.stockKey ? v.stockCount : v.stock > 0 ? String(v.stock) : "";
  const changed = !!v.stockKey && v.stockCount !== "" && Number(v.stockCount) !== v.stock;
  return (
    <div>
      <Label htmlFor={f.id}>{label}</Label>
      <Input {...f.aria} inputMode="numeric" placeholder="0" value={value}
        onChange={(ev) => patch(v.key, { stockCount: ev.target.value.replace(/\D/g, "").slice(0, 5), stockKey: v.stockKey ?? countKey() })} />
      {f.msg(changed ? (v.stock > 0 ? `Now ${v.stock}. Recorded as a stock count when you review.` : "Recorded when you review.") : undefined)}
    </div>
  );
}

/** SKU, original price, cost and low-stock alert for one option (under "Shipping & more" for a single product). */
export function OptionExtras({ v, e, patch, prefix = "" }: { v: VariantDraft; e: FieldErrors; patch: PatchOption; prefix?: string }) {
  const sku = field(v, e, "sku", prefix), compare = field(v, e, "compareAt", prefix), cost = field(v, e, "cost", prefix), alert = field(v, e, "threshold", prefix);
  const price = parseMoneyToMinor(v.price);
  const was = parseMoneyToMinor(v.compareAt);
  const off = price && was ? discountOf(price.toString(), was.toString()) : null;
  return (
    <>
      <div>
        <Label htmlFor={sku.id}>SKU</Label>
        <Input {...sku.aria} value={v.sku} maxLength={64} autoCapitalize="characters" onChange={(ev) => patch(v.key, { sku: ev.target.value.toUpperCase() })} />
        {sku.msg()}
      </div>
      <div>
        <Label htmlFor={compare.id}>Original price</Label>
        <Input {...compare.aria} inputMode="decimal" placeholder="Only a real former price" value={v.compareAt} onChange={(ev) => patch(v.key, { compareAt: ev.target.value })} />
        {compare.msg(off ? `Shown as ${off.percent}% off` : undefined)}
      </div>
      <div>
        <Label htmlFor={cost.id}>Cost ({MARKET.currencySymbol})</Label>
        <Input {...cost.aria} inputMode="decimal" placeholder="Admins only" value={v.cost ?? ""} onChange={(ev) => patch(v.key, { cost: ev.target.value })} />
        {cost.msg(costHint(v.price, v.cost))}
      </div>
      <div>
        <Label htmlFor={alert.id}>Low-stock alert at</Label>
        <Input {...alert.aria} inputMode="numeric" value={v.threshold} onChange={(ev) => patch(v.key, { threshold: ev.target.value.replace(/\D/g, "") })} />
        {alert.msg()}
      </div>
    </>
  );
}

/**
 * Options (size, colour…), shown only when the product has them: the category's fields, name, price,
 * stock and the extras for each option. Names follow the field values until the admin types their own.
 */
export function OptionsList({ variants, onChange, onRemove, newVariant, errors, fields, values }: {
  variants: VariantDraft[]; onChange: (fn: (vs: VariantDraft[]) => VariantDraft[]) => void; onRemove: (v: VariantDraft) => void;
  newVariant: (index: number, base?: Partial<VariantDraft>) => VariantDraft; errors: (v: VariantDraft) => FieldErrors;
  fields: string[]; values: Record<string, string[]>;
}) {
  const [namedByHand, setNamedByHand] = useState<Set<string>>(() => new Set(variants.filter((v) => v.name !== optionName(v.attributes, fields)).map((v) => v.key)));
  const patch: PatchOption = (key, p) => onChange((vs) => vs.map((v) => (v.key === key ? { ...v, ...p } : v)));
  const setAttr = (v: VariantDraft, f: string, value: string) => {
    const attributes = { ...v.attributes, [f]: value };
    patch(v.key, { attributes, ...(namedByHand.has(v.key) ? {} : { name: optionName(attributes, fields) }) });
  };
  const add = () => {
    const last = variants.at(-1);
    onChange((vs) => [...vs, newVariant(vs.length, last ? { price: last.price, compareAt: last.compareAt, threshold: last.threshold } : undefined)]);
  };
  return (
    <div className="space-y-3">
      <ol className="divide-y divide-line-soft rounded-lg border border-line-soft">
        {variants.map((v, i) => {
          const e = errors(v);
          const prefix = `${v.key}-`;
          const name = field(v, e, "name", prefix);
          return (
            <li key={v.key} aria-label={`Option ${i + 1}`} className="grid grid-cols-2 gap-x-3 gap-y-2 p-3 sm:grid-cols-4">
              <div className="col-span-full flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-navy">Option {i + 1}{v.name && v.name !== "Default" ? `: ${v.name}` : ""}</h4>
                {variants.length > 1 ? <Button type="button" size="sm" variant="ghost" className="text-danger" onClick={() => onRemove(v)} aria-label={`Remove option ${i + 1}`}><IconDelete aria-hidden /> Remove</Button> : null}
              </div>
              {fields.map((f) => (
                <div key={f}>
                  <Label htmlFor={`${prefix}attr-${f}`}>{f}</Label>
                  <Combobox id={`${prefix}attr-${f}`} value={v.attributes[f] ?? ""} onChange={(val) => setAttr(v, f, val)} items={filterOptions(values[f] ?? [], v.attributes[f] ?? "", (x) => x, 10).filter((x) => x !== v.attributes[f])} onPick={(val) => setAttr(v, f, val)} itemKey={(x) => x} itemLabel={(x) => x} maxLength={60} />
                </div>
              ))}
              <div>
                <Label htmlFor={name.id}>Option name</Label>
                <Input {...name.aria} value={v.name} maxLength={80} placeholder="e.g. Black, 6 ft" onChange={(ev) => { setNamedByHand((s) => new Set(s).add(v.key)); patch(v.key, { name: ev.target.value }); }} />
                {name.msg()}
              </div>
              <PriceField v={v} e={e} patch={patch} prefix={prefix} label={`Price (${MARKET.currencySymbol})`} />
              <StockField v={v} e={e} patch={patch} prefix={prefix} label="Stock" />
              <OptionExtras v={v} e={e} patch={patch} prefix={prefix} />
            </li>
          );
        })}
      </ol>
      <Button type="button" variant="outline" size="sm" onClick={add}><IconIncrease aria-hidden /> Add option</Button>
    </div>
  );
}

/** Margin hint from the admin's own figures; only admins see costs. */
function costHint(price: string, cost: string | undefined): string | undefined {
  const p = parseMoneyToMinor(price);
  const c = cost?.trim() ? parseMoneyToMinor(cost) : null;
  if (c === null || c === undefined || !p || p <= 0n) return undefined;
  const margin = Number(((p - c) * 1000n) / p) / 10;
  return `Profit ${formatMoney((p - c).toString())} each (${margin.toFixed(1)}% margin)`;
}
