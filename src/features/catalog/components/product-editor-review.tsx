"use client";
import { IconCart, IconDecrease, IconError, IconImage, IconIncrease, IconShow, IconSuccess, IconWarning, IconWishlist } from "@/components/ui/icons";
import { formatMoney, parseMoneyToMinor } from "@/lib/money/format";
import { toGrams, toMillimetres } from "../shipping-units";
import { cn } from "@/lib/cn";
import { CatalogPreviewContext } from "../live-variants";
import type { CatalogProduct } from "../types";
import type { ProductDetails, VariantDraft } from "../product-schema";
import { ProductCard } from "./product-card";
import { ProductGallery } from "./product-gallery";
import { PurchasePanel } from "./purchase-panel";
import { SelectedVariantProvider } from "./selected-variant";
import { Description, Specifications } from "./product-details";
import type { AdminPhoto } from "./product-photos";
import type { EditorCategory } from "./product-editor";

/** Stock the option will have: the admin's count once typed, otherwise the recorded stock. */
export const stockOf = (v: VariantDraft) => (v.stockKey && v.stockCount !== "" ? Number(v.stockCount) : v.stock);

/** The product exactly as shoppers would get it, built from the editor's values (nothing added). */
function previewProduct(details: ProductDetails, variants: VariantDraft[], photos: AdminPhoto[], category: EditorCategory | null): CatalogProduct | null {
  const priced = variants.flatMap((v) => {
    const price = parseMoneyToMinor(v.price);
    if (!price || price <= 0n) return [];
    const compare = parseMoneyToMinor(v.compareAt);
    return [{
      id: v.id ?? v.key, name: v.name, sku: v.sku, pricePesewas: price.toString(), compareAtPesewas: compare && compare > price ? compare.toString() : null,
      inStock: stockOf(v) > 0,
      attributes: Object.fromEntries(Object.entries(v.attributes).filter(([, x]) => x.trim())),
    }];
  });
  if (!priced.length) return null;
  return {
    id: "preview", slug: details.slug || "preview", name: details.name, description: details.description.trim() || null, brand: details.brand.trim() || null,
    categoryName: category?.name ?? "", categorySlug: category?.slug ?? null,
    imageUrl: photos[0]?.src ?? null, images: photos.map((p) => ({ src: p.src, alt: p.alt })), variants: priced,
    keyFeatures: details.keyFeatures, specifications: details.specifications,
    shipping: { weightGrams: toGrams(details.weight) ?? null, lengthMm: toMillimetres(details.length) ?? null, widthMm: toMillimetres(details.width) ?? null, heightMm: toMillimetres(details.height) ?? null },
  };
}

/**
 * Live preview beside the Product step on wide screens, as a shopper sees the product: main image,
 * name, price, availability and the buy controls (not clickable). Only the editor's own values are
 * used: a new product has no rating, and stock shows only once counted.
 */
export function EditorPreview({ details, variants, photos }: { details: ProductDetails; variants: VariantDraft[]; photos: AdminPhoto[] }) {
  const stock = variants.reduce((s, v) => s + stockOf(v), 0);
  const prices = variants.map((v) => parseMoneyToMinor(v.price)).filter((p): p is bigint => !!p && p > 0n);
  const low = prices.length ? prices.reduce((a, b) => (b < a ? b : a)) : null;
  const compare = variants.length === 1 ? parseMoneyToMinor(variants[0]!.compareAt) : null;
  const options = variants.map((v) => v.name).filter((n) => n && n !== "Default");
  const cover = photos[0];
  return (
    <aside aria-labelledby="live-preview" className="sticky top-20 hidden rounded-xl border border-line-soft bg-surface shadow-card xl:block">
      <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
        <h2 id="live-preview" className="text-lg font-bold text-navy">Live Preview</h2>
        <span className="inline-flex items-center gap-1 rounded-md bg-success-50 px-2 py-1 text-xs font-semibold text-success"><IconShow aria-hidden className="size-4" />Preview</span>
      </div>
      <div inert className="space-y-3 p-4">
        <div className="aspect-[4/3] overflow-hidden rounded-lg bg-canvas">
          {/* eslint-disable-next-line @next/next/no-img-element -- stored pictures, or a pasted link while it is copied */}
          {cover ? <img src={cover.src} alt="" referrerPolicy="no-referrer" className="size-full object-contain" /> : <IconImage aria-hidden className="m-auto mt-[22%] size-8 text-line-strong" />}
        </div>
        <p className={cn("line-clamp-2 text-lg leading-snug font-bold", details.name ? "text-navy" : "text-muted")}>{details.name || "Product name"}</p>
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-baseline gap-2">
            <span className={cn("text-2xl font-bold tabular-nums", low ? "text-ink" : "text-muted")}>{low ? `${prices.length > 1 && prices.some((p) => p !== low) ? "From " : ""}${formatMoney(low.toString())}` : formatMoney("0")}</span>
            {compare && low && compare > low ? <s className="text-sm text-muted">{formatMoney(compare.toString())}</s> : null}
          </p>
          <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold", stock > 0 ? "bg-success-50 text-success" : "bg-canvas text-muted")}>
            {stock > 0 ? <><IconSuccess aria-hidden className="size-4" />In Stock</> : "Out of stock"}
          </span>
        </div>
        {options.length ? (
          <ul className="flex flex-wrap gap-1" aria-label="Options">
            {options.slice(0, 6).map((o, n) => <li key={`${o}-${n}`} className="rounded-md border border-line-soft px-2 py-0.5 text-xs">{o}</li>)}
          </ul>
        ) : null}
        <div className="inline-flex h-10 items-center rounded-md border border-line-strong">
          <span className="flex size-10 items-center justify-center text-ink"><IconDecrease aria-hidden className="size-4" /></span>
          <span className="w-8 text-center font-semibold">1</span>
          <span className="flex size-10 items-center justify-center text-ink"><IconIncrease aria-hidden className="size-4" /></span>
        </div>
        <div className="flex gap-2">
          <span className={cn("flex h-11 flex-1 items-center justify-center gap-2 rounded-md font-semibold text-white", stock > 0 ? "bg-accent" : "bg-accent/50")}><IconCart aria-hidden className="size-5" />Add to Cart</span>
          <span className="flex size-11 items-center justify-center rounded-md border border-line-strong text-navy"><IconWishlist aria-hidden className="size-5" /></span>
        </div>
      </div>
    </aside>
  );
}

export type EditorSection = "core" | "options" | "more";

/** Review & publish: what is ready and what is missing (each with a way back to it), then the card and page as shoppers see them. */
export function ReviewStep({ details, variants, photos, category, fix }: {
  details: ProductDetails; variants: VariantDraft[]; photos: AdminPhoto[]; category: EditorCategory | null; fix: (section: EditorSection) => void;
}) {
  const product = previewProduct(details, variants, photos, category);
  const stock = variants.reduce((s, v) => s + stockOf(v), 0);
  const checks = reviewChecks({ details, variants, photos, priced: !!product && product.variants.length === variants.length, stock });

  return (
    <div className="space-y-5">
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2" aria-label="Checks">
        {checks.map((c) => (
          <li key={c.text} className="flex items-center gap-2 text-sm">
            {c.ok ? <IconSuccess aria-hidden className="size-4 text-success" /> : c.required ? <IconError aria-hidden className="size-4 text-danger" /> : <IconWarning aria-hidden className="size-4 text-warning" />}
            <span className={cn(!c.ok && c.required && "font-medium text-danger")}>{c.text}</span>
            {!c.ok ? <button type="button" onClick={() => fix(c.section)} className="font-semibold text-navy underline">Fix</button> : null}
          </li>
        ))}
      </ul>

      {product ? (
        <CatalogPreviewContext.Provider value={true}>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
            <section aria-labelledby="preview-card">
              <h3 id="preview-card" className="mb-2 text-sm font-semibold text-navy">Product card</h3>
              <div inert className="max-w-60"><ProductCard product={product} /></div>
            </section>
            <section aria-labelledby="preview-page" className="min-w-0">
              <h3 id="preview-page" className="mb-2 text-sm font-semibold text-navy">Product page</h3>
              <div inert className="space-y-5 rounded-xl border border-line-soft p-4">
                <SelectedVariantProvider initialId={(product.variants.find((v) => v.inStock) ?? product.variants[0]!).id}>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <ProductGallery photos={product.images ?? []} name={product.name} slug={product.slug} categorySlug={product.categorySlug} />
                    <div className="min-w-0">
                      {product.brand ? <p className="text-sm font-medium text-muted">{product.brand}</p> : null}
                      <p className="mt-1 text-2xl leading-tight font-bold">{product.name}</p>
                      <div className="mt-4"><PurchasePanel product={product} compact /></div>
                    </div>
                  </div>
                </SelectedVariantProvider>
                <Description text={product.description} features={product.keyFeatures} />
                <Specifications product={product} />
              </div>
            </section>
          </div>
        </CatalogPreviewContext.Provider>
      ) : null}
    </div>
  );
}

/** Publishing needs a saved photo, a name and category, and a price for every option; the rest is advice. */
export function reviewChecks({ details, variants, photos, priced, stock }: {
  details: ProductDetails; variants: VariantDraft[]; photos: AdminPhoto[]; priced: boolean; stock: number;
}): { ok: boolean; text: string; section: EditorSection; required: boolean }[] {
  const saved = photos.filter((p) => !p.state).length;
  const waiting = photos.length - saved;
  return [
    { ok: saved > 0, text: saved ? `${saved} image${saved > 1 ? "s" : ""}` : waiting ? "Images are still being saved" : "Add at least one image", section: "core", required: true },
    { ok: priced, text: priced ? (variants.length > 1 ? `${variants.length} options priced` : "Price set") : "Set the price", section: variants.length > 1 ? "options" : "core", required: true },
    { ok: stock > 0, text: stock > 0 ? `${stock} in stock` : "No stock: shown as out of stock", section: variants.length > 1 ? "options" : "core", required: false },
    { ok: !!details.description.trim(), text: details.description.trim() ? "Description added" : "No description", section: "core", required: false },
  ];
}
