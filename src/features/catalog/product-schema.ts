import { z } from "zod";
import { parseMoneyToMinor } from "@/lib/money/format";
import { MARKET } from "@/config/market";

/** Product editor fields (one product with its first option), shared by the form and the server action. */
export type ProductFormValues = { name: string; slug: string; categoryId: string; brand: string; status: string; description: string; sku: string; variantName: string; price: string; threshold: string };

export const ProductSchema = z.object({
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
