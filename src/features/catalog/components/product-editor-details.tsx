"use client";
import { useMemo, useState } from "react";
import { Combobox, filterOptions } from "@/components/ui/combobox";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Label, Textarea } from "@/components/ui/input";
import { IconSuggestions } from "@/components/ui/icons";
import { draftDescription, uniqueSlug } from "../product-codes";
import type { FieldErrors, ProductDetails, VariantDraft } from "../product-schema";
import type { EditorCatalog } from "../server/admin-catalog";
import type { EditorCategory } from "./product-editor";
import { KeyFeaturesField } from "./product-editor-shipping";

type Patch = (patch: Partial<ProductDetails>) => void;
const aria = (errors: FieldErrors, k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-error` : undefined });
const message = (errors: FieldErrors, k: string, hint?: React.ReactNode) => errors[k] ? <FieldError id={`${k}-error`}>{errors[k]}</FieldError> : hint ? <FieldHint>{hint}</FieldHint> : null;

/** Category and brand: searchable lists from the catalogue (a new brand can be typed). */
export function CategoryBrandFields({ details, onChange, errors, categories, catalog, suggestedCategory }: {
  details: ProductDetails; onChange: Patch; errors: FieldErrors; categories: EditorCategory[]; catalog: EditorCatalog;
  /** Category chosen from an imported page's words, until the admin changes it. */
  suggestedCategory: boolean;
}) {
  const [categoryText, setCategoryText] = useState<string | null>(null);
  const categoryName = categories.find((c) => c.id === details.categoryId)?.name ?? "";
  const categoryItems = filterOptions(categories, categoryText ?? "", (c) => c.name, 20);
  const brandItems = filterOptions(catalog.brands, details.brand, (b) => b, 8).filter((b) => b !== details.brand);
  return (
    <>
      <div>
        <Label htmlFor="categoryId">Category <Req /></Label>
        <Combobox
          id="categoryId" value={categoryText ?? categoryName} placeholder="Search categories" {...aria(errors, "categoryId")}
          onChange={setCategoryText} items={categoryItems} emptyText="No category matches"
          onPick={(c) => { onChange({ categoryId: c.id }); setCategoryText(null); }}
          onBlur={() => setCategoryText(null)}
          itemKey={(c) => c.id} itemLabel={(c) => c.name}
        />
        {message(errors, "categoryId", suggestedCategory ? "Suggested from the source. Check it." : undefined)}
      </div>
      <div>
        <Label htmlFor="brand">Brand</Label>
        <Combobox id="brand" value={details.brand} onChange={(brand) => onChange({ brand })} items={brandItems} onPick={(brand) => onChange({ brand })} itemKey={(b) => b} itemLabel={(b) => b} maxLength={80} placeholder="Search or type a brand" {...aria(errors, "brand")} />
        {message(errors, "brand")}
      </div>
    </>
  );
}

/** Description (with a draft built only from the form's own values) and key features. */
export function DescriptionFields({ details, onChange, errors, category, variants, fields }: {
  details: ProductDetails; onChange: Patch; errors: FieldErrors; category: string; variants: VariantDraft[]; fields: string[];
}) {
  const suggestion = draftDescription({ name: details.name, brand: details.brand, category, options: variants, fields });
  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1 flex flex-wrap items-end justify-between gap-2">
          <Label htmlFor="description" className="mb-0">Description</Label>
          <Button type="button" variant="ghost" size="sm" disabled={!!details.description.trim() || details.name.trim().length < 2} onClick={() => onChange({ description: suggestion })}>
            <IconSuggestions aria-hidden /> Draft from details
          </Button>
        </div>
        <Textarea id="description" rows={3} maxLength={4000} value={details.description} onChange={(e) => onChange({ description: e.target.value })} {...aria(errors, "description")} />
        <div className="flex items-start justify-between gap-3">
          {message(errors, "description") ?? <span />}
          <span className="mt-1 shrink-0 text-xs text-muted tabular-nums">{details.description.length} / 4000</span>
        </div>
      </div>
      <KeyFeaturesField value={details.keyFeatures} onChange={(keyFeatures) => onChange({ keyFeatures })} error={errors.keyFeatures} />
    </div>
  );
}

/** Web address: made from the name and kept unique until the admin changes it (locked once saved). */
export function WebAddressField({ details, onChange, errors, catalog, productId, locked, onTouch }: {
  details: ProductDetails; onChange: Patch; errors: FieldErrors; catalog: EditorCatalog; productId?: string;
  /** Changed by hand (or saved before): it no longer follows the name. */
  locked: boolean; onTouch: () => void;
}) {
  const taken = useMemo(() => new Set(catalog.entries.filter((e) => e.id !== productId).map((e) => e.slug)), [catalog.entries, productId]);
  return (
    <div>
      <Label htmlFor="slug">Web address</Label>
      <div className="flex items-center rounded-md border border-line-strong bg-canvas focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-navy aria-[invalid=true]:border-danger" aria-invalid={!!errors.slug}>
        <span className="shrink-0 pl-3 text-sm text-muted">/products/</span>
        <input
          id="slug" value={details.slug} maxLength={80} {...aria(errors, "slug")}
          onChange={(e) => { onTouch(); onChange({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }); }}
          onBlur={() => { if (!details.slug) onChange({ slug: uniqueSlug(details.name, taken) }); }}
          className="h-11 min-w-0 flex-1 rounded-r-md bg-surface px-2 text-base text-ink outline-none md:text-sm"
        />
      </div>
      {message(errors, "slug", locked && productId ? "Changing it breaks old links." : undefined)}
    </div>
  );
}

/** Required-field marker (the label is also checked on Review). */
export function Req() {
  return <span aria-hidden className="text-accent">*</span>;
}
