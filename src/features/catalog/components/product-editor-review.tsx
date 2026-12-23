"use client";
import { Button } from "@/components/ui/button";
import { IconArchive, IconError, IconHide, IconLoading, IconShow, IconSuccess, IconWarning } from "@/components/ui/icons";
import { parseMoneyToMinor } from "@/lib/money/format";
import { toGrams, toMillimetres } from "../shipping-units";
import { cn } from "@/lib/cn";
import { CatalogPreviewContext } from "../live-variants";
import type { CatalogProduct } from "../types";
import type { ProductDetails, VariantDraft } from "../product-schema";
import type { ProductSaveResult } from "../admin-actions";
import { ProductCard } from "./product-card";
import { ProductGallery } from "./product-gallery";
import { PurchasePanel } from "./purchase-panel";
import { SelectedVariantProvider } from "./selected-variant";
import { Description, Specifications } from "./product-details";
import type { AdminPhoto } from "./product-photos";
import type { EditorCategory, ProductStatus } from "./product-editor";

/** The product exactly as shoppers would get it, built from the editor's values (nothing added). */
function previewProduct(details: ProductDetails, variants: VariantDraft[], photos: AdminPhoto[], category: EditorCategory | null): CatalogProduct | null {
  const priced = variants.flatMap((v) => {
    const price = parseMoneyToMinor(v.price);
    if (!price || price <= 0n) return [];
    const compare = parseMoneyToMinor(v.compareAt);
    return [{
      id: v.id ?? v.key, name: v.name, sku: v.sku, pricePesewas: price.toString(), compareAtPesewas: compare && compare > price ? compare.toString() : null,
      inStock: v.stock + Number(v.openingStock || 0) > 0,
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
 * Live preview beside steps 1–4 on wide screens: the real product card from the editor's values,
 * updating as the admin types, with the options and availability shoppers would see. Ratings and
 * stock are only ever the recorded ones (a new product has no reviews and only confirmed stock).
 */
export function EditorPreview({ details, variants, photos, category }: { details: ProductDetails; variants: VariantDraft[]; photos: AdminPhoto[]; category: EditorCategory | null }) {
  const product = previewProduct(details, variants, photos, category);
  const stock = variants.reduce((s, v) => s + v.stock + Number(v.openingStock || 0), 0);
  const options = variants.map((v) => v.name).filter((n) => n && n !== "Default");
  return (
    <aside aria-labelledby="live-preview" className="sticky top-20 hidden rounded-xl border border-line-soft bg-surface p-3 shadow-sm xl:block">
      <div className="mb-2.5 flex items-center justify-between">
        <h3 id="live-preview" className="text-base font-bold text-navy">Live Preview</h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-xs font-semibold text-success"><IconShow aria-hidden className="size-3.5" />Preview</span>
      </div>
      {product ? (
        <CatalogPreviewContext.Provider value={true}>
          <div inert><ProductCard product={product} /></div>
        </CatalogPreviewContext.Provider>
      ) : (
        <div className="space-y-2 rounded-xl border border-dashed border-line-strong p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- photos come from storage or approved hosts */}
          {photos[0] ? <img src={photos[0].src} alt="" className="aspect-square w-full rounded-lg object-contain" /> : <div className="aspect-square w-full rounded-lg bg-canvas" />}
          <p className="line-clamp-2 text-sm font-semibold">{details.name || "Product title"}</p>
          <p className="text-xs text-muted">The price shows once an option has one.</p>
        </div>
      )}
      <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
        <span className="text-muted">{options.length ? `${options.length} option${options.length > 1 ? "s" : ""}` : "One option"}</span>
        <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold", stock > 0 ? "bg-success-50 text-success" : "bg-canvas text-muted")}>
          {stock > 0 ? <><IconSuccess aria-hidden className="size-3.5" />In stock</> : "No confirmed stock"}
        </span>
      </div>
      {options.length ? (
        <ul className="mt-2 flex flex-wrap gap-1" aria-label="Options">
          {options.slice(0, 6).map((o, n) => <li key={`${o}-${n}`} className="rounded-md border border-line-soft px-1.5 py-0.5 text-xs">{o}</li>)}
        </ul>
      ) : null}
    </aside>
  );
}

/** Step 5: checks, the real product card and product page, then Publish (or Move to draft / Archive). */
export function ReviewStep({ details, variants, photos, category, status, busy, onStatus, message, goTo, live }: {
  details: ProductDetails; variants: VariantDraft[]; photos: AdminPhoto[]; category: EditorCategory | null;
  status: ProductStatus; busy: boolean; onStatus: (s: ProductStatus) => void; message: ProductSaveResult | null; goTo: (step: number) => void; live: boolean;
}) {
  const product = previewProduct(details, variants, photos, category);
  const stock = variants.reduce((s, v) => s + v.stock, 0);
  const checks: { ok: boolean; text: string; step: number; required: boolean }[] = [
    { ok: photos.length > 0, text: photos.length ? `${photos.length} photo${photos.length > 1 ? "s" : ""}` : "Add at least one photo", step: 1, required: true },
    { ok: !!product && product.variants.length === variants.length, text: product ? `${variants.length} option${variants.length > 1 ? "s" : ""} with a price` : "Set a price", step: 3, required: true },
    { ok: stock > 0, text: stock > 0 ? `${stock} in stock` : "No stock yet: shown as out of stock", step: 3, required: false },
    { ok: !!details.description.trim(), text: details.description.trim() ? "Description added" : "No description yet", step: 1, required: false },
    { ok: !!details.weight.trim(), text: details.weight.trim() ? "Shipping weight added" : "No shipping weight yet", step: 4, required: false },
  ];
  const ready = checks.every((c) => c.ok || !c.required);

  return (
    <div className="space-y-6">
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {checks.map((c) => (
          <li key={c.text} className="flex items-center gap-2 text-sm">
            {c.ok ? <IconSuccess aria-hidden className="size-4 text-success" /> : c.required ? <IconError aria-hidden className="size-4 text-danger" /> : <IconWarning aria-hidden className="size-4 text-warning" />}
            <span className={cn(!c.ok && c.required && "font-medium text-danger")}>{c.text}</span>
            {!c.ok ? <button type="button" onClick={() => goTo(c.step)} className="font-semibold text-navy underline">Fix</button> : null}
          </li>
        ))}
      </ul>

      {product ? (
        <CatalogPreviewContext.Provider value={true}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
            <section aria-labelledby="preview-card">
              <h3 id="preview-card" className="mb-2 text-sm font-semibold text-navy">Product card</h3>
              <div inert className="max-w-64"><ProductCard product={product} /></div>
            </section>
            <section aria-labelledby="preview-page" className="min-w-0">
              <h3 id="preview-page" className="mb-2 text-sm font-semibold text-navy">Product page</h3>
              <div inert className="space-y-6 rounded-xl border border-line p-4 md:p-6">
                <SelectedVariantProvider initialId={(product.variants.find((v) => v.inStock) ?? product.variants[0]!).id}>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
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

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        {status !== "active" ? (
          <Button type="button" size="lg" disabled={busy || !ready || !live} onClick={() => onStatus("active")} data-testid="publish">
            {busy ? <IconLoading aria-hidden className="animate-spin" /> : <IconSuccess aria-hidden />} Publish
          </Button>
        ) : (
          <Button type="button" size="lg" variant="outline" disabled={busy || !live} onClick={() => onStatus("draft")}>
            <IconHide aria-hidden /> Move to draft
          </Button>
        )}
        {status !== "archived" ? (
          <Button type="button" variant="ghost" disabled={busy || !live} onClick={() => onStatus("archived")}><IconArchive aria-hidden /> Archive</Button>
        ) : null}
        <p role="status" aria-live="polite" className={message ? (message.ok ? "text-sm font-medium text-success" : "text-sm font-medium text-danger") : "sr-only"}>
          {message?.message ?? ""}
        </p>
      </div>
    </div>
  );
}
