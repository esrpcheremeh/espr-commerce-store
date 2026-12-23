import { z } from "zod";
import { parseMoneyToMinor } from "@/lib/money/format";
import { MARKET } from "@/config/market";
import { toGrams, toMillimetres } from "./shipping-units";

/** Product editor: the product's own fields (step 1). Status is changed only by Publish / Move to draft / Archive. */
export type ProductDetails = {
  name: string; slug: string; categoryId: string; brand: string; description: string;
  /** Up to 8 short selling points (step 1). */
  keyFeatures: string[];
  /** Specification table rows (step 4); only facts the admin has checked. */
  specifications: Spec[];
  /** Shipping weight and package size in the market's units (step 4); blank when unknown. */
  weight: string; length: string; width: string; height: string;
  /** Page the details were imported from (admins only); blank when entered by hand. */
  sourceUrl?: string;
};
export type Spec = { name: string; value: string };

/** Fields of ProductDetails edited on the Shipping step; everything else is on step 1. */
export const SHIPPING_FIELDS = ["weight", "length", "width", "height", "specifications"] as const;

export const EMPTY_DETAILS: ProductDetails = { name: "", slug: "", categoryId: "", brand: "", description: "", keyFeatures: [], specifications: [], weight: "", length: "", width: "", height: "" };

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
  /** Price came from an import: it must be checked (confirmed or changed) before it is saved. */
  importedPrice?: boolean;
};

export const DetailsSchema = z.object({
  name: z.string().trim().min(2, "Enter a product name").max(120),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens").max(80),
  categoryId: z.string().min(1, "Choose a category"),
  brand: z.string().trim().max(80),
  description: z.string().max(4000),
  keyFeatures: z.array(z.string().max(150, "Keep each feature under 150 characters")).max(8, "Up to 8 key features"),
  specifications: z.array(z.object({ name: z.string().max(60), value: z.string().max(200) }))
    .max(30, "Up to 30 specifications")
    .refine((rows) => rows.every((r) => !r.name.trim() === !r.value.trim()), "Give every specification a name and a value"),
  weight: z.string().refine((v) => toGrams(v) !== undefined, "Enter a weight, e.g. 2.5"),
  length: z.string().refine((v) => toMillimetres(v) !== undefined, "Enter a length, e.g. 12"),
  width: z.string().refine((v) => toMillimetres(v) !== undefined, "Enter a width, e.g. 8"),
  height: z.string().refine((v) => toMillimetres(v) !== undefined, "Enter a height, e.g. 4"),
  sourceUrl: z.string().max(2048).regex(/^(https?:\/\/\S+)?$/).optional(),
}).superRefine((d, ctx) => {
  const sizes = [d.length, d.width, d.height].filter((x) => x.trim()).length;
  if (sizes > 0 && sizes < 3) for (const k of ["length", "width", "height"] as const) if (!d[k].trim()) ctx.addIssue({ code: "custom", path: [k], message: "Enter all three package sizes" });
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
  importedPrice: z.boolean().optional(),
}).superRefine((v, ctx) => {
  if (v.importedPrice) ctx.addIssue({ code: "custom", path: ["price"], message: "Imported price: check it against your own price, then confirm" });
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
