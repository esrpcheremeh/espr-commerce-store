"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StepProgress } from "@/components/shared/steps";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { IconArchive, IconBack, IconCollapse, IconExpand, IconHide, IconLoading, IconNext, IconSuccess } from "@/components/ui/icons";
import { MARKET } from "@/config/market";
import { SITE } from "@/config/site";
import { DetailsSchema, issuesToErrors, variantErrors, type FieldErrors, type ProductDetails, type VariantDraft } from "../product-schema";
import { makeSku, nextProductNumber, skuPrefix, uniqueSlug, type CatalogEntry } from "../product-codes";
import { suggestCategory } from "../import/suggest-category";
import { importProductPhotos, type ImportResult } from "../import-actions";
import { fieldsFor } from "../category-fields";
import { UNITS } from "../shipping-units";
import { saveProductDraft, setProductStatus, type ProductSaveResult } from "../admin-actions";
import type { EditorCatalog } from "../server/admin-catalog";
import { usePhotoManager, type AdminPhoto } from "./product-photos";
import { ImagesPanel } from "./product-editor-media";
import { ProductStart } from "./product-editor-start";
import { CategoryBrandFields, DescriptionFields, WebAddressField } from "./product-editor-details";
import { OptionExtras, OptionsList, PriceField, StockField } from "./product-editor-pricing";
import { ShippingFields, SpecificationsField } from "./product-editor-shipping";
import { EditorPreview, ReviewStep, reviewChecks, stockOf, type EditorSection } from "./product-editor-review";

export const EDITOR_STEPS = ["Product", "Review & publish"] as const;
const LOCAL_KEY = "hc:product-editor:new";
const AUTOSAVE_MS = 1200;
const MAX_LINK_PICTURES = 6;
/** Which folded section holds each field, so a problem opens the right one. */
const DETAIL_SECTION: Record<string, EditorSection> = { name: "core", categoryId: "core", brand: "core", description: "images", keyFeatures: "images", specifications: "options", slug: "more", weight: "more", length: "more", width: "more", height: "more" };
const SINGLE_SECTION: Record<string, EditorSection> = { price: "core", stockCount: "core", name: "core", sku: "more", compareAt: "more", cost: "more", threshold: "more", attributes: "more" };

export type EditorCategory = { id: string; name: string; slug: string };
export type ProductStatus = "draft" | "active" | "archived";
type SaveState = { kind: "idle" | "saving" | "saved" | "local" | "error"; message?: string; at?: number };
type Imported = Extract<ImportResult, { ok: true }>;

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

/** A new option with the catalogue's SKU pattern (e.g. ESPR-US-016-01); SKUs are never reused. */
function makeVariant(brand: string, taken: Set<string>, existing: VariantDraft[], index: number, base?: Partial<VariantDraft>): VariantDraft {
  const prefix = skuPrefix(brand, MARKET.id, SITE.shortName.split(/\s+/).map((w) => w[0]).join(""));
  const own = existing.map((v) => new RegExp(`^${prefix}-(\\d{3,})-\\d+$`).exec(v.sku.toUpperCase())?.[1]).find(Boolean);
  const number = own ? Number(own) : nextProductNumber(prefix, taken);
  return { key: newKey(), name: "Default", sku: makeSku(prefix, number, index, taken), price: "", compareAt: "", threshold: "5", attributes: {}, stock: 0, stockCount: "", ...base };
}

/**
 * Add / Edit product in two steps: Product, then Review & publish. The product's name or a link is
 * the starting point; a link fills the form from what the page states and shows its picture at once.
 * Only category, brand, price and stock are always shown; everything else sits in folded sections.
 * Changes save as a hidden draft automatically (once the name and category are set); stock and
 * publishing change only on an explicit action. Nothing is invented: no specs, prices or stock.
 */
export function ProductEditor(props: {
  mode: "new" | "edit"; live: boolean; productId?: string; status: ProductStatus; initialStep: number;
  details: ProductDetails; variants: VariantDraft[]; photos: AdminPhoto[];
  categories: EditorCategory[]; catalog: EditorCatalog;
  /** Page title (the product's name when editing). */
  title: string;
}) {
  const { mode, live, categories, catalog } = props;
  const router = useRouter();
  // The product's id: given when editing, set by the first autosave when adding.
  const [productId, setProductId] = useState(props.productId);
  const idRef = useRef(props.productId);
  const [details, setDetails] = useState<ProductDetails>(props.details);
  const [photos, setPhotos] = useState<AdminPhoto[]>(props.photos);
  const taken = useMemo(() => new Set(catalog.entries.filter((e) => e.id !== props.productId).flatMap((e) => e.skus).map((s) => s.toUpperCase())), [catalog.entries, props.productId]);
  const [variants, setVariants] = useState<VariantDraft[]>(() => (props.variants.length ? props.variants : [makeVariant(props.details.brand, taken, [], 0)]));
  const [hasOptions, setHasOptions] = useState(props.variants.length > 1);
  const [removed, setRemoved] = useState<string[]>([]);
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [open, setOpen] = useState<Set<EditorSection>>(new Set());
  // Import: what the form held before (for Undo); imported specifications must be checked.
  const [imported, setImported] = useState<Imported | null>(null);
  const [beforeImport, setBeforeImport] = useState<{ details: ProductDetails; variants: VariantDraft[] } | null>(null);
  const [specsToCheck, setSpecsToCheck] = useState(false);
  const [specsChecked, setSpecsChecked] = useState(false);
  const [suggestedCategory, setSuggestedCategory] = useState<string | null>(null);
  const [rights, setRights] = useState(false);
  const [linkMessage, setLinkMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<ProductStatus>(props.status);
  const [step, setStep] = useState(props.initialStep >= 2 ? 2 : 1);
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<{ fields: FieldErrors; variants: Record<string, FieldErrors> }>({ fields: {}, variants: {} });
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [statusMsg, setStatusMsg] = useState<ProductSaveResult | null>(null);
  const [busy, startBusy] = useTransition();
  const dirty = useRef(false);
  const copying = useRef(false);
  const inFlight = useRef<Promise<ProductSaveResult | null> | null>(null);
  const ids = useRef(new Map<string, string>());
  const latest = useRef({ details, variants, removed });
  useEffect(() => { latest.current = { details, variants, removed }; });

  const category = categories.find((c) => c.id === details.categoryId) ?? null;
  const fields = useMemo(() => fieldsFor(category?.slug, Object.keys(catalog.values[details.categoryId] ?? {})), [category?.slug, catalog.values, details.categoryId]);
  const detailErrors = useMemo(() => { const r = DetailsSchema.safeParse(details); return r.success ? {} : issuesToErrors(r.error.issues); }, [details]);
  const linkPhotos = photos.filter((p) => p.pending);

  // Adding without an admin session (preview): unsaved work is kept on this device and offered back.
  const stored = useSyncExternalStore(noSubscribe, () => (mode === "new" && !live ? readLocal() : null), () => null);
  const [localHandled, setLocalHandled] = useState(false);
  const offerRestore = !!stored && !localHandled && !details.name;

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current || inFlight.current) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const runSave = useCallback(async (recordStock: boolean): Promise<ProductSaveResult | null> => {
    if (!live) return { ok: false, message: "Sign in with an admin account to save." };
    while (inFlight.current) await inFlight.current; // one save at a time; the next one sends the newest values
    const snap = latest.current;
    dirty.current = false;
    setSave({ kind: "saving" });
    const payload = { product: snap.details, variants: snap.variants.map((v) => ({ ...v, id: v.id ?? ids.current.get(v.key) })), removed: snap.removed, recordStock };
    const job = saveProductDraft(payload, idRef.current).catch(() => ({ ok: false, message: "Not saved. Check your connection and try again." }) as ProductSaveResult);
    inFlight.current = job;
    const r = await job;
    inFlight.current = null;
    if (r.id && !idRef.current) {
      // The draft now exists: keep editing it here, under its own address.
      idRef.current = r.id;
      setProductId(r.id);
      window.history.replaceState(null, "", `/admin/products/${r.id}/edit`);
      clearLocal();
    }
    if (r.variantIds) for (const [k, id] of Object.entries(r.variantIds)) ids.current.set(k, id);
    if (r.id) {
      setVariants((vs) => vs.map((v) => {
        const id = v.id ?? ids.current.get(v.key);
        const stock = r.stock?.[v.key];
        return { ...v, id, ...(stock !== undefined ? { stock, stockCount: "", stockKey: undefined } : {}) };
      }));
      setRemoved((rm) => rm.filter((x) => !snap.removed.includes(x)));
    }
    setServerErrors({ fields: r.fieldErrors ?? {}, variants: r.variantErrors ?? {} });
    setSave(r.id ? { kind: r.fieldErrors ? "error" : "saved", message: r.message, at: Date.now() } : { kind: "error", message: r.message });
    return r;
  }, [live]);

  // Autosave: a hidden draft once the name and category are valid; on this device in preview.
  useEffect(() => {
    if (!dirty.current) return;
    const t = setTimeout(() => {
      if (!live) {
        if (mode === "new") { try { sessionStorage.setItem(LOCAL_KEY, JSON.stringify({ details })); setSave({ kind: "local" }); } catch { /* storage unavailable */ } }
        dirty.current = false;
      } else if (!Object.keys(detailErrors).length) void runSave(false);
    }, AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [details, variants, removed, mode, live, detailErrors, runSave]);

  // Pictures from links: copied into our storage as soon as the rights are confirmed and the draft exists.
  useEffect(() => {
    if (!rights || !productId || !linkPhotos.length || copying.current) return;
    copying.current = true;
    const urls = linkPhotos.map((p) => p.src);
    void importProductPhotos(productId, urls, true).catch(() => null).then((r) => {
      copying.current = false;
      const failed = new Set(r?.failed ?? urls);
      setPhotos((list) => [...list.filter((p) => !(p.pending && urls.includes(p.src))), ...(r?.photos ?? []).map((p) => ({ ...p, isPrimary: false }))]);
      setLinkMessage(failed.size ? `${failed.size} picture${failed.size > 1 ? "s" : ""} could not be copied. Download ${failed.size > 1 ? "them" : "it"} and use Upload photos.` : null);
    });
  }, [rights, productId, linkPhotos]);

  const editDetails = (patch: Partial<ProductDetails>) => { dirty.current = true; setLocalHandled(true); setDetails((d) => ({ ...d, ...patch })); };
  const editVariants = (fn: (vs: VariantDraft[]) => VariantDraft[]) => { dirty.current = true; setVariants(fn); };
  const patchVariant = (key: string, p: Partial<VariantDraft>) => editVariants((vs) => vs.map((v) => (v.key === key ? { ...v, ...p } : v)));
  const allTaken = useMemo(() => new Set([...taken, ...variants.map((v) => v.sku.toUpperCase())]), [taken, variants]);
  const newVariant = useCallback((index: number, base?: Partial<VariantDraft>) => makeVariant(details.brand, allTaken, variants, index, base), [details.brand, allTaken, variants]);
  const takenSlugs = useMemo(() => new Set(catalog.entries.filter((e) => e.id !== productId).map((e) => e.slug)), [catalog.entries, productId]);

  const setName = (name: string) => editDetails({ name, ...(slugTouched ? {} : { slug: uniqueSlug(name, takenSlugs) }) });
  // Picking an existing product copies its brand and category as a starting point.
  const startFrom = (e: CatalogEntry) => editDetails({
    name: e.name, ...(slugTouched ? {} : { slug: uniqueSlug(e.name, takenSlugs) }),
    ...(e.brand ? { brand: e.brand } : {}), ...(e.categoryId && categories.some((c) => c.id === e.categoryId) ? { categoryId: e.categoryId } : {}),
  });
  const addLinkPhotos = (srcs: string[]) => setPhotos((list) => {
    const fresh = srcs.filter((s) => !list.some((p) => p.src === s)).slice(0, MAX_LINK_PICTURES);
    return [...list, ...fresh.map((src) => ({ id: `link-${src}`, src, alt: "", isPrimary: false, pending: true }))];
  });

  // Applies what an import found. Only fields the page stated change; prices wait for the admin's check; stock never.
  const applyImport = (r: Imported) => {
    setBeforeImport({ details, variants });
    setImported(r);
    addLinkPhotos(r.images);
    const p = r.product;
    if (!p) return;
    const suggestion = details.categoryId ? null : suggestCategory(categories, p.categoryHints, p.name);
    setSuggestedCategory(suggestion?.id ?? null);
    editDetails({
      ...(p.name ? { name: p.name, ...(slugTouched ? {} : { slug: uniqueSlug(p.name, takenSlugs) }) } : {}),
      ...(p.brand ? { brand: p.brand } : {}),
      ...(p.description ? { description: p.description } : {}),
      ...(p.specifications.length ? { specifications: p.specifications } : {}),
      ...(suggestion ? { categoryId: suggestion.id } : {}),
      sourceUrl: r.sourceUrl,
    });
    if (p.specifications.length) { setSpecsToCheck(true); setSpecsChecked(false); }
    const pristine = variants.length <= 1 && variants.every((v) => !v.id && !v.price.trim());
    const priceOf = (x?: { amount: string; currency: string }) => (x && x.currency === MARKET.currency ? x.amount : "");
    if (pristine && (p.variants.length || p.price)) {
      const list = p.variants.length ? p.variants : [{ name: "Default", attributes: {}, price: p.price }];
      editVariants(() => list.map((v, i) => makeVariant(p.brand ?? details.brand, taken, [], i, { name: v.name, attributes: v.attributes, price: priceOf(v.price), importedPrice: !!priceOf(v.price) })));
      setHasOptions(list.length > 1);
    }
  };
  const undoImport = () => {
    if (!beforeImport) return;
    setDetails(beforeImport.details);
    setVariants(beforeImport.variants);
    setHasOptions(beforeImport.variants.length > 1);
    setPhotos((list) => list.filter((p) => !p.pending));
    setSpecsToCheck(false);
    setSuggestedCategory(null);
    setBeforeImport(null);
    setImported(null);
    dirty.current = true;
  };

  // Problems shown once the admin asks to review (and whatever the server reported).
  const allVariantErrors = (v: VariantDraft): FieldErrors => ({ ...variantErrors(v), ...serverErrors.variants[v.key] });
  const errors = attempted ? { ...detailErrors, ...serverErrors.fields } : serverErrors.fields;
  // Autosave skips options that are not finished yet; those problems show only once the admin asks to review.
  const optionErrors = (v: VariantDraft): FieldErrors => (attempted ? allVariantErrors(v) : {});
  const specsPending = specsToCheck && !specsChecked;
  const problemSections = (): EditorSection[] => {
    const out = new Set<EditorSection>(Object.keys({ ...detailErrors, ...serverErrors.fields }).map((k) => DETAIL_SECTION[k] ?? "core"));
    for (const v of variants) for (const k of Object.keys(allVariantErrors(v))) out.add(hasOptions ? "options" : SINGLE_SECTION[k] ?? "more");
    if (specsPending) out.add("options");
    return [...out];
  };

  const toggle = (s: EditorSection, force?: boolean) => setOpen((o) => { const n = new Set(o); if (force ?? !n.has(s)) n.add(s); else n.delete(s); return n; });
  const showSection = (s: EditorSection) => {
    setStep(1);
    if (s !== "core") toggle(s, true);
    window.setTimeout(() => document.getElementById(`section-${s}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  async function review() {
    setAttempted(true);
    const problems = problemSections();
    if (problems.length) { for (const s of problems) if (s !== "core") toggle(s, true); showSection(problems[0]!); return; }
    if (live) {
      const r = await runSave(true);
      if (!r?.id || r.fieldErrors || !r.ok) { for (const s of problemSections()) if (s !== "core") toggle(s, true); return; }
    }
    setStep(2);
    if (idRef.current) window.history.replaceState(null, "", `/admin/products/${idRef.current}/edit?step=review`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const back = () => {
    setStep(1);
    if (idRef.current) window.history.replaceState(null, "", `/admin/products/${idRef.current}/edit`);
  };

  async function saveDraftNow() {
    setAttempted(true);
    if (Object.keys(detailErrors).length) { showSection(problemSections()[0] ?? "core"); return; }
    await runSave(true);
  }

  const changeStatus = (to: ProductStatus) => startBusy(async () => {
    if (!idRef.current) return;
    if (dirty.current || inFlight.current) await runSave(true);
    const r = await setProductStatus(idRef.current, to);
    setStatusMsg(r);
    if (r.ok) setStatus(to);
  });

  const removeOption = (v: VariantDraft) => { if (v.id) setRemoved((r) => [...r, v.id!]); editVariants((vs) => vs.filter((x) => x.key !== v.key)); };
  const readyPhotos = photos.filter((p) => !p.uploading);
  const saving = save.kind === "saving";
  const manager = usePhotoManager({ productId, onChange: setPhotos });
  const single = variants[0]!;
  const stock = variants.reduce((s, v) => s + stockOf(v), 0);
  const priced = variants.every((v) => !Object.keys(variantErrors(v)).length);
  const publishable = reviewChecks({ details, variants, photos: readyPhotos, linkPhotos: linkPhotos.length, priced, stock }).every((c) => c.ok || !c.required);

  const statusText = saving ? "Saving…" : save.kind === "saved" ? `Draft saved ${new Date(save.at!).toLocaleTimeString(MARKET.lang, { hour: "numeric", minute: "2-digit", timeZone: MARKET.timeZone })}` : save.kind === "local" ? "Saved on this device" : save.kind === "error" ? null : status === "active" ? "In the store" : status === "archived" ? "Archived" : "Draft: hidden from the store";
  const sectionSummary: Record<EditorSection, string> = {
    core: "",
    images: [readyPhotos.length ? `${readyPhotos.length} photo${readyPhotos.length > 1 ? "s" : ""}` : "No photos", details.description.trim() ? "description" : "", details.keyFeatures.filter(Boolean).length ? `${details.keyFeatures.filter(Boolean).length} features` : ""].filter(Boolean).join(" · "),
    options: [hasOptions ? `${variants.length} options` : "One option", details.specifications.length ? `${details.specifications.length} specs` : ""].filter(Boolean).join(" · "),
    more: [single.sku && !hasOptions ? single.sku : "", details.weight ? `${details.weight} ${UNITS.weight}` : ""].filter(Boolean).join(" · "),
  };

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="text-sm">
            <ol className="flex items-center gap-1.5 text-muted">
              <li><Link href="/admin/products" className="font-medium text-navy hover:underline">Products</Link></li>
              <li aria-hidden><IconNext className="size-3.5" /></li>
              <li aria-current="page" className="truncate font-medium text-ink">{mode === "new" ? "Add Product" : "Edit Product"}</li>
            </ol>
          </nav>
          <h1 className="truncate text-2xl leading-tight font-bold text-navy">{props.title}</h1>
          <p role="status" aria-live="polite" className="text-sm text-muted">{save.kind === "error" ? <span className="font-medium text-danger">{save.message}</span> : statusText}</p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={saveDraftNow} disabled={saving || !live}>
          {saving ? <IconLoading aria-hidden className="animate-spin" /> : null}Save draft
        </Button>
      </header>

      {offerRestore ? (
        <Notice tone="info">
          You have an unsaved product{stored.name ? `: ${stored.name}` : ""}.{" "}
          <button type="button" className="font-semibold underline" onClick={() => { setDetails({ ...props.details, ...stored }); setLocalHandled(true); }}>Restore it</button>{" or "}
          <button type="button" className="font-semibold underline" onClick={() => { clearLocal(); setLocalHandled(true); }}>start over</button>
        </Notice>
      ) : null}

      <StepProgress steps={EDITOR_STEPS} current={step} label="Product editor steps" onSelect={(n) => (n === 1 ? back() : void review())} reachable={2} className="max-w-md" />

      <div className={step === 1 ? "grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_17rem]" : undefined}>
        <Card>
          <CardContent className="p-3.5 md:p-4">
            {step === 1 ? (
              <div className="space-y-1">
                <div id="section-core" className="space-y-3 pb-3">
                  <ProductStart
                    name={details.name} onName={setName} onPickExisting={startFrom} error={errors.name}
                    catalog={catalog} categories={categories} productId={productId} skus={variants.map((v) => v.sku)} slug={details.slug}
                    photos={photos} onLinkPhoto={(src) => addLinkPhotos([src])} onImported={applyImport} onUndo={undoImport} imported={beforeImport ? imported : null}
                    live={live} rights={rights} onRights={setRights}
                  />
                  {linkMessage ? <p role="status" className="text-sm font-medium text-danger">{linkMessage}</p> : null}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                    <CategoryBrandFields details={details} onChange={editDetails} errors={errors} categories={categories} catalog={catalog} suggestedCategory={!!suggestedCategory && suggestedCategory === details.categoryId} />
                    {hasOptions ? (
                      <p className="col-span-2 text-sm text-muted">Price and stock are set for each option under <button type="button" className="font-semibold text-navy underline" onClick={() => showSection("options")}>Options & specifications</button>.</p>
                    ) : (
                      <>
                        <PriceField v={single} e={optionErrors(single)} patch={patchVariant} />
                        <StockField v={single} e={optionErrors(single)} patch={patchVariant} />
                      </>
                    )}
                  </div>
                </div>

                <Section id="images" title="Images & description" summary={sectionSummary.images} open={open.has("images")} onToggle={() => toggle("images")}>
                  <ImagesPanel productId={productId} live={live} photos={photos} setPhotos={setPhotos} manager={manager} />
                  <DescriptionFields details={details} onChange={editDetails} errors={errors} category={category?.name ?? ""} variants={variants} fields={fields} />
                </Section>

                <Section id="options" title="Options & specifications" summary={sectionSummary.options} open={open.has("options")} onToggle={() => toggle("options")}>
                  <label className="flex min-h-9 items-center gap-2 text-sm">
                    <input type="checkbox" className="size-4 accent-navy" checked={hasOptions} disabled={hasOptions && variants.length > 1}
                      onChange={(e) => { setHasOptions(e.target.checked); if (e.target.checked && variants.length === 1) editVariants((vs) => [...vs, newVariant(1, { price: vs[0]!.price, threshold: vs[0]!.threshold })]); }} />
                    This product comes in options{fields.length ? ` (${fields.join(", ").toLowerCase()})` : " (size, colour…)"}
                    {hasOptions && variants.length > 1 ? <span className="text-xs text-muted">Remove options to turn this off.</span> : null}
                  </label>
                  {hasOptions ? <OptionsList variants={variants} onChange={editVariants} onRemove={removeOption} newVariant={newVariant} errors={optionErrors} fields={fields} values={catalog.values[details.categoryId] ?? {}} /> : null}
                  {specsToCheck ? (
                    <Notice tone={specsChecked ? "success" : "warning"}>
                      <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-navy" checked={specsChecked} onChange={(e) => setSpecsChecked(e.target.checked)} /> The specifications came from {details.sourceUrl ? new URL(details.sourceUrl).hostname.replace(/^www\./, "") : "another site"}. I have checked them.</label>
                    </Notice>
                  ) : null}
                  <SpecificationsField details={details} onChange={editDetails} errors={errors} />
                </Section>

                <Section id="more" title="Shipping & more" summary={sectionSummary.more} open={open.has("more")} onToggle={() => toggle("more")}>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-4">
                    <div className="col-span-2 sm:col-span-4"><WebAddressField details={details} onChange={editDetails} errors={errors} catalog={catalog} productId={productId} locked={slugTouched} onTouch={() => setSlugTouched(true)} /></div>
                    {!hasOptions ? <OptionExtras v={single} e={optionErrors(single)} patch={patchVariant} /> : null}
                    <ShippingFields details={details} onChange={editDetails} errors={errors} />
                  </div>
                </Section>
              </div>
            ) : (
              <ReviewStep details={details} variants={variants} photos={readyPhotos} linkPhotos={linkPhotos.length} category={category} fix={showSection} />
            )}
          </CardContent>
        </Card>
        {step === 1 ? <EditorPreview details={details} variants={variants} photos={readyPhotos} category={category} /> : null}
      </div>

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 border-t border-line-soft bg-surface/95 backdrop-blur lg:bottom-0 lg:-mx-6">
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 lg:px-6">
          {step === 1 ? (
            <>
              <Button type="button" variant="outline" onClick={() => router.push("/admin/products")}>Cancel</Button>
              <Button type="button" className="ml-auto" onClick={review} disabled={saving} data-testid="editor-next">
                {saving ? <IconLoading aria-hidden className="animate-spin" /> : null}Review product<IconNext aria-hidden />
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={back}><IconBack aria-hidden /> Back</Button>
              <p role="status" aria-live="polite" className={cn("min-w-0 flex-1 text-sm font-medium", statusMsg ? (statusMsg.ok ? "text-success" : "text-danger") : "sr-only")}>{statusMsg?.message ?? ""}</p>
              {status !== "archived" && productId ? <Button type="button" variant="ghost" disabled={busy || !live} onClick={() => changeStatus("archived")}><IconArchive aria-hidden /> Archive</Button> : null}
              {status !== "active" ? (
                <Button type="button" disabled={busy || !publishable || !live || !productId} onClick={() => changeStatus("active")} data-testid="publish">
                  {busy ? <IconLoading aria-hidden className="animate-spin" /> : <IconSuccess aria-hidden />} Publish
                </Button>
              ) : (
                <Button type="button" variant="outline" disabled={busy || !live} onClick={() => changeStatus("draft")}><IconHide aria-hidden /> Move to draft</Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** A folded group of optional fields: one row with its title, a short summary and a chevron. */
function Section({ id, title, summary, open, onToggle, children }: { id: EditorSection; title: string; summary: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section id={`section-${id}`} aria-labelledby={`section-${id}-h`} className="scroll-mt-20 border-t border-line-soft">
      <h3 id={`section-${id}-h`}>
        <button type="button" aria-expanded={open} aria-controls={`section-${id}-body`} onClick={onToggle} className="flex min-h-12 w-full items-center gap-3 text-left">
          <span className="text-base font-medium text-ink">{title}</span>
          <span className="ml-auto truncate text-xs text-muted">{summary}</span>
          {open ? <IconCollapse aria-hidden className="size-5 shrink-0 text-muted" /> : <IconExpand aria-hidden className="size-5 shrink-0 text-muted" />}
        </button>
      </h3>
      {open ? <div id={`section-${id}-body`} className="space-y-3 pb-4">{children}</div> : null}
    </section>
  );
}
