"use client";
import { IconError, IconShow, IconSuccess, IconWarning } from "@/components/ui/icons";
import { parseMoneyToMinor } from "@/lib/money/format";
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
 * Live preview beside the Product step on wide screens: the real product card from the editor's values,
 * updating as the admin types, with the options and availability shoppers would see. Ratings and
 * stock are only ever the recorded ones (a new product has no reviews and only confirmed stock).
 */
export function EditorPreview({ details, variants, photos, category }: { details: ProductDetails; variants: VariantDraft[]; photos: AdminPhoto[]; category: EditorCategory | null }) {
  const product = previewProduct(details, variants, photos, category);
  const stock = variants.reduce((s, v) => s + stockOf(v), 0);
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

export type EditorSection = "core" | "images" | "options" | "more";

/** Review & publish: what is ready and what is missing (each with a way back to it), then the card and page as shoppers see them. */
export function ReviewStep({ details, variants, photos, linkPhotos, category, fix }: {
  details: ProductDetails; variants: VariantDraft[]; photos: AdminPhoto[]; linkPhotos: number; category: EditorCategory | null; fix: (section: EditorSection) => void;
}) {
  const product = previewProduct(details, variants, photos, category);
  const stock = variants.reduce((s, v) => s + stockOf(v), 0);
  const checks = reviewChecks({ details, variants, photos, linkPhotos, priced: !!product && product.variants.length === variants.length && !variants.some((v) => v.importedPrice), stock });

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

/** Publishing needs a photo, a name and category, and a confirmed price for every option; the rest is advice. */
export function reviewChecks({ details, variants, photos, linkPhotos, priced, stock }: {
  details: ProductDetails; variants: VariantDraft[]; photos: AdminPhoto[]; linkPhotos: number; priced: boolean; stock: number;
}): { ok: boolean; text: string; section: EditorSection; required: boolean }[] {
  const saved = photos.filter((p) => !p.pending).length;
  return [
    { ok: saved > 0, text: saved ? `${saved} photo${saved > 1 ? "s" : ""}` : "Add at least one photo", section: "images", required: true },
    ...(linkPhotos ? [{ ok: false, text: `Confirm you may use ${linkPhotos > 1 ? `${linkPhotos} pictures` : "the picture"} from a link`, section: "core" as const, required: false }] : []),
    { ok: priced, text: priced ? `${variants.length > 1 ? `${variants.length} options, each` : "Price"} confirmed` : "Set and confirm the price", section: variants.length > 1 ? "options" : "core", required: true },
    { ok: stock > 0, text: stock > 0 ? `${stock} in stock` : "No stock: shown as out of stock", section: variants.length > 1 ? "options" : "core", required: false },
    { ok: !!details.description.trim(), text: details.description.trim() ? "Description added" : "No description", section: "images", required: false },
  ];
}
