"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Combobox, filterOptions } from "@/components/ui/combobox";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Label, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { IconSuggestions } from "@/components/ui/icons";
import { draftDescription, findDuplicates, uniqueSlug, type CatalogEntry } from "../product-codes";
import type { FieldErrors, ProductDetails, VariantDraft } from "../product-schema";
import type { EditorCatalog } from "../server/admin-catalog";
import type { EditorCategory } from "./product-editor";
import { KeyFeaturesField } from "./product-editor-shipping";

const REASON = { sku: "same SKU", slug: "same URL", name: "same name", similar: "similar name" } as const;

/** Step 1: name, URL, category, brand, description and key features, with suggestions from the catalogue only. */
export function DetailsStep({ details, onChange, errors, categories, catalog, productId, slugLocked, fields, variants, suggestedCategory = null }: {
  details: ProductDetails; onChange: (patch: Partial<ProductDetails>) => void; errors: FieldErrors;
  categories: EditorCategory[]; catalog: EditorCatalog; productId?: string; slugLocked: boolean;
  fields: string[]; variants: VariantDraft[];
  /** Category chosen from an imported page's words, until the admin changes it. */
  suggestedCategory?: string | null;
}) {
  const [slugTouched, setSlugTouched] = useState(slugLocked);
  const [categoryText, setCategoryText] = useState<string | null>(null);
  const others = useMemo(() => catalog.entries.filter((e) => e.id !== productId), [catalog.entries, productId]);
  const takenSlugs = useMemo(() => new Set(others.map((e) => e.slug)), [others]);
  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? "";
  const duplicates = findDuplicates({ id: productId, name: details.name, slug: details.slug, skus: variants.map((v) => v.sku) }, others);

  const setName = (name: string) => onChange({ name, ...(slugTouched ? {} : { slug: uniqueSlug(name, takenSlugs) }) });
  // Picking an existing product copies its brand and category as a starting point.
  const startFrom = (e: CatalogEntry) => onChange({
    name: e.name, ...(slugTouched ? {} : { slug: uniqueSlug(e.name, takenSlugs) }),
    ...(e.brand ? { brand: e.brand } : {}), ...(e.categoryId && categories.some((c) => c.id === e.categoryId) ? { categoryId: e.categoryId } : {}),
  });

  const nameItems = details.name.trim().length >= 2 ? filterOptions(others, details.name, (e) => e.name, 6) : [];
  const categoryItems = filterOptions(categories, categoryText ?? "", (c) => c.name, 20);
  const brandItems = filterOptions(catalog.brands, details.brand, (b) => b, 8).filter((b) => b !== details.brand);
  const aria = (k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-error` : `${k}-hint` });
  const message = (k: string, hint?: React.ReactNode) => errors[k] ? <FieldError id={`${k}-error`}>{errors[k]}</FieldError> : hint ? <FieldHint id={`${k}-hint`}>{hint}</FieldHint> : null;
  const suggestion = draftDescription({ name: details.name, brand: details.brand, category: categoryName(details.categoryId), options: variants, fields });

  return (
    <div className="grid grid-cols-1 content-start gap-x-3 gap-y-2.5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Label htmlFor="name">Product title <Req /></Label>
        <Combobox
          id="name" value={details.name} onChange={setName} items={nameItems} onPick={startFrom} maxLength={120} placeholder="e.g. ESPR 4K UHD Smart TV" {...aria("name")}
          itemKey={(e) => e.id} itemLabel={(e) => `${e.name}, ${categoryName(e.categoryId) || "no category"}`}
          renderItem={(e) => <span className="flex min-w-0 flex-1 items-center justify-between gap-3"><span className="truncate">{e.name}</span><span className="shrink-0 text-xs text-muted">{categoryName(e.categoryId)}{e.status !== "active" ? ` · ${e.status}` : ""}</span></span>}
        />
        {message("name", "Pick an existing product to copy its brand and category.")}
        {duplicates.length ? (
          <Notice tone="warning" className="mt-2">
            Possible duplicate:{" "}
            {duplicates.map((d, i) => (
              <span key={d.entry.id}>{i ? ", " : ""}<Link href={`/admin/products/${d.entry.id}/edit`} className="font-semibold underline">{d.entry.name}</Link> ({REASON[d.reason]})</span>
            ))}
          </Notice>
        ) : null}
      </div>

      <div>
        <Label htmlFor="categoryId">Category <Req /></Label>
        <Combobox
          id="categoryId" value={categoryText ?? categoryName(details.categoryId)} placeholder="Search categories" {...aria("categoryId")}
          onChange={setCategoryText} items={categoryItems} emptyText="No category matches"
          onPick={(c) => { onChange({ categoryId: c.id }); setCategoryText(null); }}
          onBlur={() => setCategoryText(null)}
          itemKey={(c) => c.id} itemLabel={(c) => c.name}
        />
        {message("categoryId", suggestedCategory ? "Suggested from the source page. Check it." : fields.length ? `Options: ${fields.join(", ")}` : "Where shoppers will find it.")}
      </div>

      <div>
        <Label htmlFor="brand">Brand</Label>
        <Combobox id="brand" value={details.brand} onChange={(brand) => onChange({ brand })} items={brandItems} onPick={(brand) => onChange({ brand })} itemKey={(b) => b} itemLabel={(b) => b} maxLength={80} {...aria("brand")} />
        {message("brand")}
      </div>

      <div className="sm:col-span-2">
        <Label htmlFor="slug">Web address</Label>
        <div className="flex items-center rounded-md border border-line-strong bg-canvas focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-navy aria-[invalid=true]:border-danger" aria-invalid={!!errors.slug}>
          <span className="shrink-0 pl-3 text-sm text-muted">/products/</span>
          <input
            id="slug" value={details.slug} maxLength={80} {...aria("slug")}
            onChange={(e) => { setSlugTouched(true); onChange({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }); }}
            className="h-11 min-w-0 flex-1 rounded-r-md bg-surface px-2 text-base text-ink outline-none md:text-sm"
          />
        </div>
        {message("slug", slugTouched ? "Changing it breaks old links." : "Made from the name; kept unique.")}
      </div>

      <div className="sm:col-span-2">
        <div className="mb-1.5 flex flex-wrap items-end justify-between gap-2">
          <Label htmlFor="description" className="mb-0">Description</Label>
          <Button type="button" variant="ghost" size="sm" disabled={!!details.description.trim() || details.name.trim().length < 2} onClick={() => onChange({ description: suggestion })} title={details.description.trim() ? "Clear the description to use a suggestion" : undefined}>
            <IconSuggestions aria-hidden /> Suggest from details
          </Button>
        </div>
        <Textarea id="description" rows={3} maxLength={4000} value={details.description} onChange={(e) => onChange({ description: e.target.value })} {...aria("description")} />
        <div className="flex items-start justify-between gap-3">
          {message("description", "Lines starting with “-” show as a checklist.") ?? <span />}
          <span className="mt-1 shrink-0 text-xs text-muted tabular-nums" aria-live="off">{details.description.length} / 4000</span>
        </div>
      </div>

      <div className="sm:col-span-2">
        <KeyFeaturesField value={details.keyFeatures} onChange={(keyFeatures) => onChange({ keyFeatures })} error={errors.keyFeatures} />
      </div>
    </div>
  );
}

/** Required-field marker (the label is also checked on Next). */
function Req() {
  return <span aria-hidden className="text-accent">*</span>;
}

