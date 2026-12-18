"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { IconLoading, IconSave } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError, FieldHint, Input, Label, NativeSelect, Textarea } from "@/components/ui/input";
import { formatMoney, parseMoneyToMinor } from "@/lib/money/format";
import { MARKET } from "@/config/market";
import { slugify } from "../slug";
import { ProductSchema as Schema, type ProductFormValues } from "../product-schema";
import { saveProduct, type ProductSaveResult } from "../admin-actions";

type Category = { id: string; name: string };

/** Product editor: validated in the browser and again on the server, then saved to the catalogue. */
export function ProductForm({ categories, initial, mode, productId, live = true }: { categories: Category[]; initial?: Partial<ProductFormValues>; mode: "new" | "edit"; productId?: string; live?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState<ProductSaveResult | null>(null);
  const [values, setValues] = useState<ProductFormValues>({
    name: "", slug: "", categoryId: "", brand: "", status: "draft", description: "", sku: "", variantName: "Standard", price: "", threshold: "5", ...initial,
  });
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [showErrors, setShowErrors] = useState(false);
  const result = useMemo(() => Schema.safeParse(values), [values]);
  const errors: Record<string, string> = {
    ...(showErrors && !result.success ? Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message])) : {}),
    ...(saved?.fieldErrors ?? {}),
  };
  const submit = () => {
    setShowErrors(true);
    setSaved(null);
    if (!result.success || !live) return;
    start(async () => {
      const r = await saveProduct(values, mode === "edit" ? productId : undefined);
      setSaved(r);
      if (r.ok && mode === "new" && r.id) router.push(`/admin/products/${r.id}/edit?created=1`);
    });
  };
  const pesewas = parseMoneyToMinor(values.price);

  const set = (k: keyof ProductFormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const v = e.target.value;
    setSaved(null);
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
    <form noValidate onSubmit={(e) => { e.preventDefault(); submit(); }} className="grid gap-6 xl:grid-cols-[2fr_1fr]">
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
            {field("threshold", "Low-stock alert at", <Input {...aria("threshold")} inputMode="numeric" value={values.threshold} onChange={set("threshold")} />, "Stock changes only through recorded stock movements (Inventory).")}
          </CardContent>
        </Card>
      </div>
      <div className="space-y-4">
        <Card>
          <CardHeader><CardTitle>Save</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            {mode === "new" ? <p className="text-muted">New products start as drafts. Add a photo, then set the status to Active to show it in the store. Stock is added under Inventory.</p> : null}
            <Button type="submit" className="w-full" disabled={pending}>{pending ? <IconLoading aria-hidden className="animate-spin" /> : <IconSave aria-hidden />} {mode === "new" ? "Create product" : "Save changes"}</Button>
            <p role="status" aria-live="polite" className={saved ? (saved.ok ? "text-sm font-medium text-success" : "text-sm font-medium text-danger") : "sr-only"}>{saved?.message ?? ""}</p>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
