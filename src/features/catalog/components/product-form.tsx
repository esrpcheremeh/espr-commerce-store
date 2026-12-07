"use client";
import { useMemo, useState } from "react";
import { z } from "zod";
import { Info, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, FieldHint, Input, Label, NativeSelect, Textarea } from "@/components/ui/input";
import { formatMoney, parseMoneyToMinor } from "@/lib/money/format";
import { MARKET } from "@/config/market";
import { slugify } from "../slug";

type Category = { id: string; name: string };
export type ProductFormValues = { name: string; slug: string; categoryId: string; brand: string; status: string; description: string; sku: string; variantName: string; price: string; threshold: string };

const Schema = z.object({
  name: z.string().trim().min(2, "Enter a product name").max(120),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens"),
  categoryId: z.string().min(1, "Choose a category"),
  brand: z.string().max(80),
  status: z.enum(["draft", "active", "archived"]),
  description: z.string().max(4000),
  sku: z.string().trim().min(2, "Enter a SKU").max(64).regex(/^[A-Za-z0-9._-]+$/, "Letters, numbers, dot, dash or underscore"),
  variantName: z.string().trim().min(1, "Enter an option name, e.g. Standard").max(80),
  price: z.string().refine((v) => (parseMoneyToMinor(v) ?? 0n) > 0n, `Enter a price in ${MARKET.currencyName}, e.g. 125.50`),
  threshold: z.string().regex(/^\d{1,5}$/, "Enter a whole number"),
});

/**
 * Product editor with full validation. Saving is intentionally not connected in Phase 1: catalogue
 * writes go live only after the catalogue workflow (images, variants, publish controls, audit) is
 * implemented and verified. The form explains this instead of pretending to save.
 */
export function ProductForm({ categories, initial, mode }: { categories: Category[]; initial?: Partial<ProductFormValues>; mode: "new" | "edit" }) {
  const [values, setValues] = useState<ProductFormValues>({
    name: "", slug: "", categoryId: "", brand: "", status: "draft", description: "", sku: "", variantName: "Standard", price: "", threshold: "5", ...initial,
  });
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [showErrors, setShowErrors] = useState(false);
  const result = useMemo(() => Schema.safeParse(values), [values]);
  const errors = showErrors && !result.success ? Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message])) as Record<string, string> : {};
  const pesewas = parseMoneyToMinor(values.price);

  const set = (k: keyof ProductFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const v = e.target.value;
    setValues((s) => ({ ...s, [k]: v, ...(k === "name" && !slugTouched ? { slug: slugify(v) } : {}) }));
  };
  const field = (k: keyof ProductFormValues, label: string, input: React.ReactNode, hint?: string) => (
    <div>
      <Label htmlFor={k}>{label}</Label>
      {input}
      {errors[k] ? <FieldError id={`${k}-error`}>{errors[k]}</FieldError> : hint ? <FieldHint>{hint}</FieldHint> : null}
    </div>
  );
  const aria = (k: string) => ({ id: k, name: k, "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-error` : undefined });

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); setShowErrors(true); }} className="grid gap-6 xl:grid-cols-[2fr_1fr]">
      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Product details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">{field("name", "Name", <Input {...aria("name")} value={values.name} onChange={set("name")} />)}</div>
            {field("slug", "URL slug", <Input {...aria("slug")} value={values.slug} onChange={(e) => { setSlugTouched(true); set("slug")(e); }} />, `Product page: /products/${values.slug || "…"}`)}
            {field("brand", "Brand (optional)", <Input {...aria("brand")} value={values.brand} onChange={set("brand")} />)}
            {field("categoryId", "Category", (
              <NativeSelect {...aria("categoryId")} value={values.categoryId} onChange={set("categoryId")}>
                <option value="">Choose a category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </NativeSelect>
            ))}
            {field("status", "Status", (
              <NativeSelect {...aria("status")} value={values.status} onChange={set("status")}>
                <option value="draft">Draft (hidden)</option>
                <option value="active">Active (visible in store)</option>
                <option value="archived">Archived</option>
              </NativeSelect>
            ))}
            <div className="md:col-span-2">{field("description", "Description", <Textarea {...aria("description")} rows={5} value={values.description} onChange={set("description")} />)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Price and stock</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {field("variantName", "Option name", <Input {...aria("variantName")} value={values.variantName} onChange={set("variantName")} />, "e.g. Standard, 1.8 L, Size L")}
            {field("sku", "SKU", <Input {...aria("sku")} value={values.sku} onChange={set("sku")} autoCapitalize="characters" />)}
            {field("price", `Price (${MARKET.currencySymbol})`, <Input {...aria("price")} inputMode="decimal" value={values.price} onChange={set("price")} placeholder="0.00" />, pesewas ? `Customers see ${formatMoney(pesewas)}` : `${MARKET.currencyLongName}, up to 2 decimal places`)}
            {field("threshold", "Low-stock alert at", <Input {...aria("threshold")} inputMode="numeric" value={values.threshold} onChange={set("threshold")} />, "Stock levels change only through recorded stock movements (Inventory).")}
          </CardContent>
        </Card>
      </div>
      <div className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Save</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="flex gap-2 text-muted"><Info aria-hidden className="mt-0.5 size-4 shrink-0 text-navy" />Saving products is switched on when the catalogue workflow (images, variants, publishing and audit trail) is complete and verified. You can check the form now; nothing is stored.</p>
            <Button type="submit" variant="outline" className="w-full">Check details</Button>
            {showErrors && result.success ? <p role="status" className="text-sm font-medium text-success">All details are valid.</p> : null}
            <Button type="button" className="w-full" disabled aria-describedby="save-note"><Save aria-hidden /> {mode === "new" ? "Create product" : "Save changes"}</Button>
            <p id="save-note" className="text-xs text-muted">Not yet available.</p>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
