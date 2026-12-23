"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StepProgress } from "@/components/shared/steps";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { IconBack, IconCart, IconInventory, IconLoading, IconNext, IconSave, IconSelected, IconShipping, IconVariants } from "@/components/ui/icons";
import { MARKET } from "@/config/market";
import { SITE } from "@/config/site";
import { DetailsSchema, issuesToErrors, SHIPPING_FIELDS, variantErrors, type FieldErrors, type ProductDetails, type VariantDraft } from "../product-schema";
import { makeSku, nextProductNumber, skuPrefix, uniqueSlug } from "../product-codes";
import { suggestCategory } from "../import/suggest-category";
import { importProductPhotos, type ImportResult } from "../import-actions";
import { fieldsFor } from "../category-fields";
import { saveProductDraft, setProductStatus, type ProductSaveResult } from "../admin-actions";
import type { EditorCatalog } from "../server/admin-catalog";
import { EditorGallery, usePhotoManager, type AdminPhoto } from "./product-photos";
import { MediaTabs } from "./product-editor-media";
import { DetailsStep } from "./product-editor-details";
import { PricingStep, VariantsStep } from "./product-editor-pricing";
import { ShippingStep } from "./product-editor-shipping";
import { EditorPreview, ReviewStep } from "./product-editor-review";

export const EDITOR_STEPS = ["Product details", "Variants", "Inventory & pricing", "Shipping", "Review & publish"] as const;
const STEP_ICONS = [IconCart, IconVariants, IconInventory, IconShipping, IconSelected];
const NEXT_LABELS = ["Next: Variants", "Next: Inventory & pricing", "Next: Shipping", "Next: Review"] as const;
const LAST = EDITOR_STEPS.length;
/** Option fields checked on each step; the server still checks every field on save. */
const OPTION_FIELDS: Record<number, readonly string[]> = { 2: ["name", "sku", "attributes"], 3: ["price", "compareAt", "threshold", "openingStock", "cost"] };
const pick = (e: FieldErrors, keys: readonly string[]) => Object.fromEntries(Object.entries(e).filter(([k]) => keys.includes(k)));
const omit = (e: FieldErrors, keys: readonly string[]) => Object.fromEntries(Object.entries(e).filter(([k]) => !keys.includes(k)));
const LOCAL_KEY = "hc:product-editor:new";
const AUTOSAVE_MS = 1200;

export type EditorCategory = { id: string; name: string; slug: string };
export type ProductStatus = "draft" | "active" | "archived";
type SaveState = { kind: "idle" | "saving" | "saved" | "local" | "error"; message?: string; at?: number };

const noSubscribe = () => () => {};
let localCache: { raw: string | null; value: Partial<ProductDetails> | null } = { raw: null, value: null };
function readLocal(): Partial<ProductDetails> | null {
  let raw: string | null = null;
  try { raw = sessionStorage.getItem(LOCAL_KEY); } catch { /* storage unavailable */ }
  if (raw !== localCache.raw) {
    let value: Partial<ProductDetails> | null = null;
    try { const d = raw ? (JSON.parse(raw) as { details?: Partial<ProductDetails> }).details : undefined; value = d?.name ? d : null; } catch { /* unreadable */ }
    localCache = { raw, value };
  }
  return localCache.value;
}
function clearLocal() {
  try { sessionStorage.removeItem(LOCAL_KEY); } catch { /* storage unavailable */ }
}

let keySeq = 0;
const newKey = () => `k${Date.now().toString(36)}${(keySeq++).toString(36)}`;

/**
 * Add / Edit product: one editor in five steps (Details & images, Variants, Inventory & pricing,
 * Shipping, Review & publish) for every screen size, with a live product-card preview beside it on
 * wide screens. Changes autosave as a draft (to this device until the product exists, then to the
 * catalogue); publishing is a separate, explicit action. Everything shown comes from the database
 * or from what the admin typed: no specs, prices or stock are invented.
 */
export function ProductEditor(props: {
  mode: "new" | "edit"; live: boolean; productId?: string; status: ProductStatus; initialStep: number;
  details: ProductDetails; variants: VariantDraft[]; photos: AdminPhoto[];
  categories: EditorCategory[]; catalog: EditorCatalog;
  /** Page title (the product's name when editing) and a notice shown under it. */
  title: string; notice?: React.ReactNode;
}) {
  const { mode, live, productId, categories, catalog } = props;
  const router = useRouter();
  const [details, setDetails] = useState<ProductDetails>(props.details);
  // Photos change at once on upload, reorder and removal; a fresh server copy replaces them when it arrives.
  const [photos, setPhotos] = useState<AdminPhoto[]>(props.photos);
  const [serverPhotos, setServerPhotos] = useState(props.photos);
  if (serverPhotos !== props.photos) {
    setServerPhotos(props.photos);
    setPhotos((now) => [...props.photos, ...now.filter((p) => p.uploading)]);
  }
  const [variants, setVariants] = useState<VariantDraft[]>(props.variants);
  const [removed, setRemoved] = useState<string[]>([]);
  const [gallery, setGallery] = useState(0);
  // Import: what the form held before, so the admin can undo it; imported specifications must be checked.
  const [beforeImport, setBeforeImport] = useState<{ details: ProductDetails; variants: VariantDraft[] } | null>(null);
  const [specsToCheck, setSpecsToCheck] = useState(false);
  const [specsChecked, setSpecsChecked] = useState(false);
  const [suggestedCategory, setSuggestedCategory] = useState<string | null>(null);
  const [status, setStatus] = useState<ProductStatus>(props.status);
  const [step, setStep] = useState(mode === "new" ? 1 : Math.min(LAST, Math.max(1, props.initialStep)));
  const [attempted, setAttempted] = useState<Set<number>>(new Set());
  const [serverErrors, setServerErrors] = useState<{ fields: FieldErrors; variants: Record<string, FieldErrors> }>({ fields: {}, variants: {} });
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [statusMsg, setStatusMsg] = useState<ProductSaveResult | null>(null);
  const [busy, startBusy] = useTransition();
  const dirty = useRef(false);
  const inFlight = useRef<Promise<ProductSaveResult | null> | null>(null);
  const ids = useRef(new Map<string, string>());
  const latest = useRef({ details, variants, removed });
  useEffect(() => { latest.current = { details, variants, removed }; });

  const category = categories.find((c) => c.id === details.categoryId) ?? null;
  const fields = useMemo(() => fieldsFor(category?.slug, Object.keys(catalog.values[details.categoryId] ?? {})), [category?.slug, catalog.values, details.categoryId]);
  const detailErrors = useMemo(() => { const r = DetailsSchema.safeParse(details); return r.success ? {} : issuesToErrors(r.error.issues); }, [details]);

  // New product: unsaved work is kept on this device and offered back after a reload.
  const stored = useSyncExternalStore(noSubscribe, () => (mode === "new" ? readLocal() : null), () => null);
  const [localHandled, setLocalHandled] = useState(false);
  const offerRestore = !!stored && !localHandled && !details.name;

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current || inFlight.current) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const runSave = useCallback(async (recordOpeningStock: boolean): Promise<ProductSaveResult | null> => {
    if (!live) return { ok: false, message: "Sign in with an admin account to save." };
    while (inFlight.current) await inFlight.current; // one save at a time; the next one sends the newest values
    const snap = latest.current;
    dirty.current = false;
    setSave({ kind: "saving" });
    const payload = {
      product: snap.details,
      variants: snap.variants.map((v) => ({ ...v, id: v.id ?? ids.current.get(v.key) })),
      removed: snap.removed,
      recordOpeningStock,
    };
    const job = saveProductDraft(payload, productId).catch(() => ({ ok: false, message: "Not saved. Check your connection and try again." }) as ProductSaveResult);
    inFlight.current = job;
    const r = await job;
    inFlight.current = null;
    if (r.variantIds) for (const [k, id] of Object.entries(r.variantIds)) ids.current.set(k, id);
    if (r.id || r.ok) {
      setVariants((vs) => vs.map((v) => {
        const id = v.id ?? ids.current.get(v.key);
        const stock = r.stock?.[v.key];
        return { ...v, id, ...(stock !== undefined ? { stock, openingStock: stock > 0 ? "" : v.openingStock } : {}) };
      }));
      setRemoved((rm) => rm.filter((x) => !snap.removed.includes(x)));
    }
    setServerErrors({ fields: r.fieldErrors ?? {}, variants: r.variantErrors ?? {} });
    setSave(r.id ? { kind: r.ok ? "saved" : "error", message: r.message, at: Date.now() } : { kind: "error", message: r.message });
    return r;
  }, [live, productId]);

  // Autosave: to the catalogue once the product exists, otherwise to this device.
  useEffect(() => {
    if (!dirty.current) return;
    const t = setTimeout(() => {
      if (mode === "new") {
        try { sessionStorage.setItem(LOCAL_KEY, JSON.stringify({ details })); setSave({ kind: "local" }); } catch { /* storage unavailable */ }
        dirty.current = false;
      } else if (!Object.keys(detailErrors).length) void runSave(false);
    }, AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [details, variants, removed, mode, detailErrors, runSave]);

  const editDetails = (patch: Partial<ProductDetails>) => { dirty.current = true; setLocalHandled(true); setDetails((d) => ({ ...d, ...patch })); };
  const editVariants = (fn: (vs: VariantDraft[]) => VariantDraft[]) => { dirty.current = true; setVariants(fn); };

  // SKUs follow the catalogue's pattern (e.g. ESPR-US-016-01) and are never reused.
  const taken = useMemo(() => new Set([...catalog.entries.filter((e) => e.id !== productId).flatMap((e) => e.skus), ...variants.map((v) => v.sku)].map((s) => s.toUpperCase())), [catalog.entries, productId, variants]);
  const newVariant = useCallback((index: number, base?: Partial<VariantDraft>): VariantDraft => {
    const prefix = skuPrefix(details.brand, MARKET.id, SITE.shortName.split(/\s+/).map((w) => w[0]).join(""));
    const own = variants.map((v) => new RegExp(`^${prefix}-(\\d{3,})-\\d+$`).exec(v.sku.toUpperCase())?.[1]).find(Boolean);
    const number = own ? Number(own) : nextProductNumber(prefix, taken);
    return { key: newKey(), name: "Default", sku: makeSku(prefix, number, index, taken), price: "", compareAt: "", threshold: "5", attributes: {}, stock: 0, openingStock: "", ...base };
  }, [details.brand, taken, variants]);

  const goTo = (n: number) => {
    // Products saved before this editor may have no option yet: start one so the option steps are never empty.
    if ((n === 2 || n === 3) && variants.length === 0) setVariants([newVariant(0)]);
    setStep(n);
    if (productId) window.history.replaceState(null, "", `/admin/products/${productId}/edit?step=${n}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const stepDetailErrors = (n: number) => (n === 1 ? omit(detailErrors, SHIPPING_FIELDS) : n === 4 ? pick(detailErrors, SHIPPING_FIELDS) : {});
  const stepValid = (n: number) => {
    if (n === 4 && specsToCheck && !specsChecked) return false;
    if (n === 1 || n === 4) return !Object.keys(stepDetailErrors(n)).length;
    const keys = OPTION_FIELDS[n];
    return keys ? variants.length > 0 && variants.every((v) => !Object.keys(pick(variantErrors(v), keys)).length) : true;
  };

  async function next() {
    setAttempted((a) => new Set(a).add(step));
    if (!stepValid(step)) return;
    if (!live) { if (mode === "edit") goTo(step + 1); return; }
    if (step <= 4) {
      const r = await runSave(step === 3);
      if (!r?.id) return;
      if (mode === "new") {
        await copyPending(r.id);
        clearLocal();
        router.replace(`/admin/products/${r.id}/edit?step=2&created=1`);
        return;
      }
      // Product fields must save on every step; prices (step 3) need every option saved.
      if (r.fieldErrors || (step === 3 && !r.ok)) return;
    }
    goTo(step + 1);
  }

  async function saveDraftNow() {
    setAttempted((a) => new Set(a).add(1).add(4));
    if (Object.keys(detailErrors).length) { goTo(Object.keys(stepDetailErrors(1)).length ? 1 : 4); return; }
    const r = await runSave(true);
    if (mode === "new" && r?.id) {
      await copyPending(r.id);
      clearLocal();
      router.replace(`/admin/products/${r.id}/edit?step=1&created=1`);
    }
  }

  /** Imported pictures chosen before the product existed (rights already confirmed): copy them now. */
  async function copyPending(id: string) {
    const urls = photos.filter((p) => p.pending).map((p) => p.src);
    if (urls.length) await importProductPhotos(id, urls, true).catch(() => null);
  }

  // Applies what an import found. Only fields the page stated change; prices wait for the admin's check; stock never.
  const applyImport = (r: Extract<ImportResult, { ok: true }>) => {
    setBeforeImport({ details, variants });
    const p = r.product;
    if (!p) return;
    const takenSlugs = new Set(catalog.entries.filter((e) => e.id !== productId).map((e) => e.slug));
    const suggestion = details.categoryId ? null : suggestCategory(categories, p.categoryHints, p.name);
    setSuggestedCategory(suggestion?.id ?? null);
    editDetails({
      ...(p.name ? { name: p.name, ...(mode === "new" ? { slug: uniqueSlug(p.name, takenSlugs) } : {}) } : {}),
      ...(p.brand ? { brand: p.brand } : {}),
      ...(p.description ? { description: p.description } : {}),
      ...(p.specifications.length ? { specifications: p.specifications } : {}),
      ...(suggestion ? { categoryId: suggestion.id } : {}),
      sourceUrl: r.sourceUrl,
    });
    if (p.specifications.length) { setSpecsToCheck(true); setSpecsChecked(false); }
    const pristine = variants.every((v) => !v.id && !v.price.trim()) && variants.length <= 1;
    const priceOf = (x?: { amount: string; currency: string }) => (x && x.currency === MARKET.currency ? x.amount : "");
    if (pristine && (p.variants.length || p.price)) {
      const list = p.variants.length ? p.variants : [{ name: "Default", attributes: {}, price: p.price }];
      editVariants(() => list.map((v, i) => newVariant(i, { name: v.name, attributes: v.attributes, price: priceOf(v.price), importedPrice: !!priceOf(v.price) })));
    }
  };
  const undoImport = () => {
    if (!beforeImport) return;
    setDetails(beforeImport.details);
    setVariants(beforeImport.variants);
    setPhotos((list) => list.filter((p) => !p.pending));
    setSpecsToCheck(false);
    setSuggestedCategory(null);
    setBeforeImport(null);
    dirty.current = true;
  };

  const changeStatus = (to: ProductStatus) => startBusy(async () => {
    if (!productId) return;
    if (dirty.current || inFlight.current) await runSave(true);
    const r = await setProductStatus(productId, to);
    setStatusMsg(r);
    if (r.ok) setStatus(to);
  });

  const show = (n: number) => attempted.has(n);
  const errors = { ...(show(1) ? stepDetailErrors(1) : {}), ...(show(4) ? stepDetailErrors(4) : {}), ...serverErrors.fields };
  const optionErrors = (v: VariantDraft): FieldErrors => {
    const e = variantErrors(v);
    return { ...(show(2) ? pick(e, OPTION_FIELDS[2]!) : {}), ...(show(3) ? pick(e, OPTION_FIELDS[3]!) : {}), ...serverErrors.variants[v.key] };
  };
  const removeOption = (v: VariantDraft) => { if (v.id) setRemoved((r) => [...r, v.id!]); editVariants((vs) => vs.filter((x) => x.key !== v.key)); };
  const optionProps = { variants, onChange: editVariants, onRemove: removeOption, newVariant, errors: optionErrors, fields, values: catalog.values[details.categoryId] ?? {} };
  const readyPhotos = photos.filter((p) => !p.uploading);
  const saving = save.kind === "saving";
  const manager = usePhotoManager({ productId, onChange: setPhotos });

  const statusText = saving ? "Saving…" : save.kind === "saved" ? `Draft saved ${new Date(save.at!).toLocaleTimeString(MARKET.lang, { hour: "numeric", minute: "2-digit", timeZone: MARKET.timeZone })}` : save.kind === "local" ? "Saved on this device" : save.kind === "error" ? null : status === "active" ? "In the store" : status === "archived" ? "Archived" : "Draft: hidden from the store";

  return (
    <div className="space-y-3 md:space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="mb-1 text-sm">
            <ol className="flex items-center gap-1.5 text-muted">
              <li><Link href="/admin/products" className="font-medium text-navy hover:underline">Products</Link></li>
              <li aria-hidden><IconNext className="size-3.5" /></li>
              <li aria-current="page" className="truncate font-medium text-ink">{mode === "new" ? "Add Product" : "Edit Product"}</li>
            </ol>
          </nav>
          <h1 className="text-2xl leading-tight font-bold text-navy md:text-[1.75rem]">{props.title}</h1>
          <p className="mt-0.5 text-sm text-muted">
            {mode === "new" ? "Create a new product or import it from a link." : "Change details, options, prices and shipping."}{" "}
            <span role="status" aria-live="polite" className="whitespace-nowrap">{save.kind === "error" ? <span className="font-medium text-danger">{save.message}</span> : <>· {statusText}</>}</span>
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" className="md:h-11 md:px-4" onClick={saveDraftNow} disabled={saving || !live}>
          {saving ? <IconLoading aria-hidden className="animate-spin" /> : <IconSave aria-hidden />} Save as draft
        </Button>
      </header>
      {props.notice}

      {offerRestore ? (
        <Notice tone="info">
          You have an unsaved product{stored.name ? `: ${stored.name}` : ""}.{" "}
          <button type="button" className="font-semibold underline" onClick={() => { setDetails({ ...props.details, ...stored }); setLocalHandled(true); }}>Restore it</button>{" or "}
          <button type="button" className="font-semibold underline" onClick={() => { clearLocal(); setLocalHandled(true); }}>start over</button>
        </Notice>
      ) : null}

      <StepProgress steps={EDITOR_STEPS} icons={STEP_ICONS} numbered current={step} label="Product editor steps" onSelect={mode === "edit" ? goTo : undefined} reachable={mode === "edit" ? LAST : 0} />

      <div className={step < LAST ? "grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_17rem]" : undefined}>
        <Card>
          <CardContent className="space-y-4 p-3.5 md:p-4">
            {step === 1 ? (
              <>
                <MediaTabs productId={productId} live={live} photos={photos} setPhotos={setPhotos} manager={manager} onImported={applyImport} onUndo={undoImport} canUndo={!!beforeImport} />
                <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
                  <EditorGallery photos={photos} manager={manager} selected={gallery} onSelect={setGallery} />
                  <DetailsStep details={details} onChange={editDetails} errors={errors} categories={categories} catalog={catalog} productId={productId} slugLocked={mode === "edit"} fields={fields} variants={variants}
                    suggestedCategory={suggestedCategory === details.categoryId ? suggestedCategory : null} />
                </div>
              </>
            ) : step === 2 ? (
              <VariantsStep {...optionProps} />
            ) : step === 3 ? (
              <PricingStep {...optionProps} />
            ) : step === 4 ? (
              <>
                {specsToCheck ? (
                  <Notice tone={specsChecked ? "success" : "warning"}>
                    <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-navy" checked={specsChecked} onChange={(e) => setSpecsChecked(e.target.checked)} /> The specifications came from {details.sourceUrl ? new URL(details.sourceUrl).hostname.replace(/^www\./, "") : "another site"}. I have checked them.</label>
                  </Notice>
                ) : null}
                <ShippingStep details={details} onChange={editDetails} errors={errors} />
              </>
            ) : (
              <ReviewStep details={details} variants={variants} photos={readyPhotos} category={category} status={status} busy={busy} onStatus={changeStatus} message={statusMsg} goTo={goTo} live={live} />
            )}
          </CardContent>
        </Card>
        {step < LAST ? <EditorPreview details={details} variants={variants} photos={readyPhotos} category={category} /> : null}
      </div>

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 border-t border-line-soft bg-surface/95 backdrop-blur lg:bottom-0 lg:-mx-6">
        <div className="flex items-center gap-3 px-4 py-2.5 lg:px-6">
          {step === 1 ? (
            <Button type="button" variant="outline" onClick={() => router.push("/admin/products")}>Cancel</Button>
          ) : (
            <Button type="button" variant="outline" onClick={() => goTo(step - 1)}><IconBack aria-hidden /> Back</Button>
          )}
          <ol aria-hidden className="ml-auto hidden items-center gap-1.5 sm:flex">
            {EDITOR_STEPS.map((s2, i) => <li key={s2} className={cn("size-2 rounded-full", i + 1 === step ? "bg-accent" : i + 1 < step ? "bg-navy" : "bg-line")} />)}
          </ol>
          {step < LAST ? (
            <Button type="button" variant="secondary" className="ml-auto sm:ml-3" onClick={next} disabled={saving || (!live && mode === "new")} data-testid="editor-next">
              {saving ? <IconLoading aria-hidden className="animate-spin" /> : null}{NEXT_LABELS[step - 1]}<IconNext aria-hidden />
            </Button>
          ) : (
            <Button type="button" variant="secondary" className="ml-auto sm:ml-3" onClick={() => router.push("/admin/products")}>Done<IconNext aria-hidden /></Button>
          )}
        </div>
      </div>
    </div>
  );
}
