import { z } from "zod";
import { parseMoneyToMinor } from "@/lib/money/format";
import { MARKET } from "@/config/market";

/** Product editor: the product's own fields (step 1). Status is changed only by Publish / Move to draft / Archive. */
export type ProductDetails = { name: string; slug: string; categoryId: string; brand: string; description: string };

/** One option (variant) as edited in step 3. `key` identifies it in the browser before it has a database id. */
export type VariantDraft = {
  key: string; id?: string; name: string; sku: string; price: string; compareAt: string; threshold: string;
  attributes: Record<string, string>;
  /** Stock held now (recorded movements only); read-only in the editor. */
  stock: number;
  /** Recorded once as a restock movement when the option has no stock yet. */
  openingStock: string;
  /** Optional unit cost (admins only; for profit). Blank keeps the last recorded cost. */
  cost?: string;
};

export const DetailsSchema = z.object({
  name: z.string().trim().min(2, "Enter a product name").max(120),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens").max(80),
  categoryId: z.string().min(1, "Choose a category"),
  brand: z.string().trim().max(80),
  description: z.string().max(4000),
});

const money = (v: string) => parseMoneyToMinor(v) ?? 0n;

export const VariantSchema = z.object({
  name: z.string().trim().min(1, "Enter an option name").max(80),
  sku: z.string().trim().min(2, "Enter a SKU").max(64).regex(/^[A-Za-z0-9._-]+$/, "Letters, numbers, dot, dash or underscore"),
  price: z.string().refine((v) => money(v) > 0n, `Enter a price in ${MARKET.currencyName}, e.g. 125.50`),
  compareAt: z.string(),
  threshold: z.string().regex(/^\d{1,5}$/, "Enter a whole number"),
  openingStock: z.string().regex(/^\d{0,5}$/, "Enter a whole number"),
  cost: z.string().optional().refine((v) => !v?.trim() || parseMoneyToMinor(v) !== null, "Enter a cost, e.g. 42.50"),
  attributes: z.record(z.string().max(40), z.string().trim().max(60)),
}).superRefine((v, ctx) => {
  if (v.compareAt.trim() && money(v.compareAt) <= money(v.price)) ctx.addIssue({ code: "custom", path: ["compareAt"], message: "Original price must be higher than the price" });
});

export type FieldErrors = Record<string, string>;

/** First message per field, keyed by field name. */
export function issuesToErrors(issues: readonly z.core.$ZodIssue[]): FieldErrors {
  const out: FieldErrors = {};
  for (const i of issues) out[String(i.path[0])] ??= i.message;
  return out;
}

/** Problems that keep an option from being saved, keyed by field. Empty when it is ready. */
export function variantErrors(v: VariantDraft): FieldErrors {
  const r = VariantSchema.safeParse(v);
  return r.success ? {} : issuesToErrors(r.error.issues);
}
