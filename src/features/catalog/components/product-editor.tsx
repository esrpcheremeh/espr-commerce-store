"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { IconArchive, IconBack, IconCollapse, IconExpand, IconHide, IconLoading, IconNext, IconSave, IconSelected, IconSuccess } from "@/components/ui/icons";
import { MARKET } from "@/config/market";
import { SITE } from "@/config/site";
import { DetailsSchema, issuesToErrors, variantErrors, type FieldErrors, type ProductDetails, type VariantDraft } from "../product-schema";
import { makeSku, nextProductNumber, skuPrefix, uniqueSlug, type CatalogEntry } from "../product-codes";
import { suggestCategory } from "../import/suggest-category";
import type { ImportResult } from "../import-actions";
import { fieldsFor } from "../category-fields";
import { UNITS } from "../shipping-units";
import { saveProductDraft, setProductStatus, type ProductSaveResult } from "../admin-actions";
import type { EditorCatalog } from "../server/admin-catalog";
import { usePhotos, type AdminPhoto } from "./product-photos";
import { ImageSources } from "./product-editor-media";
import { AutoValue, CategoryBrandFields, DescriptionField, KeyFeatureChips, NameField, WebAddressField } from "./product-editor-details";
import { OptionExtras, OptionsList, PriceField, StockField } from "./product-editor-pricing";
import { ShippingFields, SpecificationsField } from "./product-editor-shipping";
import { EditorPreview, ReviewStep, reviewChecks, stockOf, type EditorSection } from "./product-editor-review";

export const EDITOR_STEPS = ["Product details", "Review & publish"] as const;
const LOCAL_KEY = "hc:product-editor:new";
const AUTOSAVE_MS = 1200;
/** Which folded section holds each field, so a problem opens the right one. */
const DETAIL_SECTION: Record<string, EditorSection> = { specifications: "options", slug: "more", weight: "more", length: "more", width: "more", height: "more" };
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
 * Add / Edit product in two steps: Product details, then Review & publish. Paste a link (or several)
 * and the pictures appear at once and are stored; a product page also suggests the name, category,
 * brand, description and specifications it states. The admin confirms them, enters the price and the
 * stock actually on hand, and publishes. Drafts save automatically once the name and category are set;
 * stock and publishing change only on an explicit action. Nothing is invented: no specs, prices or stock.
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
  const taken = useMemo(() => new Set(catalog.entries.filter((e) => e.id !== props.productId).flatMap((e) => e.skus).map((s) => s.toUpperCase())), [catalog.entries, props.productId]);
  const [variants, setVariants] = useState<VariantDraft[]>(() => (props.variants.length ? props.variants : [makeVariant(props.details.brand, taken, [], 0)]));
  const [hasOptions, setHasOptions] = useState(props.variants.length > 1);
  const [removed, setRemoved] = useState<string[]>([]);
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [open, setOpen] = useState<Set<EditorSection>>(new Set());
  const [status, setStatus] = useState<ProductStatus>(props.status);
  const [step, setStep] = useState(props.initialStep >= 2 ? 2 : 1);
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<{ fields: FieldErrors; variants: Record<string, FieldErrors> }>({ fields: {}, variants: {} });
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [statusMsg, setStatusMsg] = useState<ProductSaveResult | null>(null);
  const [busy, startBusy] = useTransition();
  const dirty = useRef(false);
  const inFlight = useRef<Promise<ProductSaveResult | null> | null>(null);
  const ids = useRef(new Map<string, string>());
  const latest = useRef({ details, variants, removed, slugTouched });
  useEffect(() => { latest.current = { details, variants, removed, slugTouched }; });

  const category = categories.find((c) => c.id === details.categoryId) ?? null;
  const fields = useMemo(() => fieldsFor(category?.slug, Object.keys(catalog.values[details.categoryId] ?? {})), [category?.slug, catalog.values, details.categoryId]);
  const detailErrors = useMemo(() => { const r = DetailsSchema.safeParse(details); return r.success ? {} : issuesToErrors(r.error.issues); }, [details]);
  const takenSlugs = useMemo(() => new Set(catalog.entries.filter((e) => e.id !== productId).map((e) => e.slug)), [catalog.entries, productId]);

  // Adding without an admin session (preview): unsaved work is kept on this device and offered back.
  const stored = useSyncExternalStore(noSubscribe, () => (mode === "new" && !live ? readLocal() : null), () => null);
  const [localHandled, setLocalHandled] = useState(false);
  const offerRestore = !!stored && !localHandled && !details.name;

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current || inFlight.current) e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const editDetails = (patch: Partial<ProductDetails>) => { dirty.current = true; setLocalHandled(true); setDetails((d) => ({ ...d, ...patch })); };
  const editVariants = (fn: (vs: VariantDraft[]) => VariantDraft[]) => { dirty.current = true; setVariants(fn); };
  const patchVariant = (key: string, p: Partial<VariantDraft>) => editVariants((vs) => vs.map((v) => (v.key === key ? { ...v, ...p } : v)));

  // What a product page states fills only the fields still empty; prices and stock never.
  const onImported = useCallback((r: Imported) => {
    const p = r.product;
    if (!p) return;
    const { details: d, variants: vs, slugTouched: locked } = latest.current;
    const patch: Partial<ProductDetails> = { sourceUrl: d.sourceUrl || r.sourceUrl };
    if (p.name && !d.name.trim()) { patch.name = p.name; if (!locked) patch.slug = uniqueSlug(p.name, takenSlugs); }
    if (p.brand && !d.brand.trim()) patch.brand = p.brand;
    if (p.description && !d.description.trim()) patch.description = p.description;
    if (p.specifications.length && !d.specifications.length) patch.specifications = p.specifications;
    if (!d.categoryId) { const c = suggestCategory(categories, p.categoryHints, p.name); if (c) patch.categoryId = c.id; }
    dirty.current = true;
    setDetails((x) => ({ ...x, ...patch }));
    const pristine = vs.length === 1 && !vs[0]!.id && !vs[0]!.price.trim();
    if (pristine && p.variants.length > 1) {
      editVariants(() => p.variants.map((v, i) => makeVariant(p.brand ?? d.brand, taken, [], i, { name: v.name, attributes: v.attributes })));
      setHasOptions(true);
    }
  }, [categories, taken, takenSlugs]);
  const photoStore = usePhotos({ productId, live, initial: props.photos, onImported });
  const photos = photoStore.photos;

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
    setSave(r.id ? { kind: r.fieldErrors || !r.ok ? "error" : "saved", message: r.message, at: Date.now() } : { kind: "error", message: r.message });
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

  const allTaken = useMemo(() => new Set([...taken, ...variants.map((v) => v.sku.toUpperCase())]), [taken, variants]);
  const newVariant = useCallback((index: number, base?: Partial<VariantDraft>) => makeVariant(details.brand, allTaken, variants, index, base), [details.brand, allTaken, variants]);

  const setName = (name: string) => editDetails({ name, ...(slugTouched ? {} : { slug: uniqueSlug(name, takenSlugs) }) });
  // Picking an existing product copies its brand and category as a starting point.
  const startFrom = (e: CatalogEntry) => editDetails({
    name: e.name, ...(slugTouched ? {} : { slug: uniqueSlug(e.name, takenSlugs) }),
    ...(e.brand ? { brand: e.brand } : {}), ...(e.categoryId && categories.some((c) => c.id === e.categoryId) ? { categoryId: e.categoryId } : {}),
  });

  // The stock actually on hand is entered by the admin for a new product (0 is a real answer).
  const stockMissing = (v: VariantDraft) => mode === "new" && v.stock === 0 && !(v.stockKey && v.stockCount !== "");
  const allVariantErrors = (v: VariantDraft): FieldErrors => ({ ...(stockMissing(v) ? { stockCount: "Enter the stock you have (0 if none)." } : {}), ...variantErrors(v), ...serverErrors.variants[v.key] });
  const errors = attempted ? { ...detailErrors, ...serverErrors.fields } : serverErrors.fields;
  // Autosave skips options that are not finished yet; those problems show only once the admin asks to review.
  const optionErrors = (v: VariantDraft): FieldErrors => (attempted ? allVariantErrors(v) : {});
  const problemSections = (): EditorSection[] => {
    const out = new Set<EditorSection>(Object.keys({ ...detailErrors, ...serverErrors.fields }).map((k) => DETAIL_SECTION[k] ?? "core"));
    for (const v of variants) for (const k of Object.keys(allVariantErrors(v))) out.add(hasOptions ? "options" : SINGLE_SECTION[k] ?? "more");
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
      if (!r?.id || r.fieldErrors || !r.ok) {
        // The state holding these errors updates after this render, so read them from the result.
        const out = new Set<EditorSection>(Object.keys(r?.fieldErrors ?? {}).map((k) => DETAIL_SECTION[k] ?? "core"));
        for (const e of Object.values(r?.variantErrors ?? {})) for (const k of Object.keys(e)) out.add(hasOptions ? "options" : SINGLE_SECTION[k] ?? "more");
        const list = [...out];
        for (const s of list) if (s !== "core") toggle(s, true);
        if (list.length) showSection(list[0]!);
        return;
      }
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
  const saving = save.kind === "saving";
  const single = variants[0]!;
  const stock = variants.reduce((s, v) => s + stockOf(v), 0);
  const priced = variants.every((v) => !Object.keys(variantErrors(v)).length);
  const publishable = reviewChecks({ details, variants, photos, priced, stock }).every((c) => c.ok || !c.required);

  const savedAt = save.at ? new Date(save.at).toLocaleTimeString(MARKET.lang, { hour: "numeric", minute: "2-digit", timeZone: MARKET.timeZone }) : "";
  const statusText = saving ? "Saving…" : save.kind === "saved" ? `Draft saved ${savedAt}` : save.kind === "local" ? "Saved on this device" : null;
  const sectionSummary: Record<Exclude<EditorSection, "core">, string> = {
    options: [hasOptions ? `${variants.length} options` : "One option", details.specifications.length ? `${details.specifications.length} specs` : ""].filter(Boolean).join(" · "),
    more: [details.weight ? `${details.weight} ${UNITS.weight}` : "", single.compareAt && !hasOptions ? "original price" : ""].filter(Boolean).join(" · "),
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="text-sm">
            <ol className="flex items-center gap-1.5 text-muted">
              <li><Link href="/admin/products" className="font-medium text-navy hover:underline">Products</Link></li>
              <li aria-hidden><IconNext className="size-3.5" /></li>
              <li aria-current="page" className="truncate font-medium text-navy">{mode === "new" ? "Add Product" : "Edit Product"}</li>
            </ol>
          </nav>
          <h1 className="truncate text-2xl leading-tight font-bold text-navy md:text-3xl">{props.title}</h1>
          <p className="text-sm text-muted">
            {mode === "new" ? "Create a product in one simple flow. Paste a link, and we'll fetch the details for you."
              : status === "active" ? "In the store" : status === "archived" ? "Archived" : "Draft: hidden from the store"}
          </p>
        </div>
        <div className="flex items-center gap-2 max-sm:w-full max-sm:flex-row-reverse max-sm:justify-end sm:flex-col sm:items-end sm:gap-1">
          <Button type="button" variant="outline" onClick={saveDraftNow} disabled={saving || !live}>
            {saving ? <IconLoading aria-hidden className="animate-spin" /> : <IconSave aria-hidden />}Save as draft
          </Button>
          <p role="status" aria-live="polite" className="text-xs text-muted">{save.kind === "error" ? <span className="font-medium text-danger">{save.message}</span> : statusText}</p>
        </div>
      </header>

      {offerRestore ? (
        <Notice tone="info">
          You have an unsaved product{stored.name ? `: ${stored.name}` : ""}.{" "}
          <button type="button" className="font-semibold underline" onClick={() => { setDetails({ ...props.details, ...stored }); setLocalHandled(true); }}>Restore it</button>{" or "}
          <button type="button" className="font-semibold underline" onClick={() => { clearLocal(); setLocalHandled(true); }}>start over</button>
        </Notice>
      ) : null}

      <Steps step={step} onSelect={(n) => (n === 1 ? back() : void review())} />

      <div className={step === 1 ? "grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]" : undefined}>
        <div className="rounded-xl border border-line-soft bg-surface p-3.5 shadow-card md:p-4">
          {step === 1 ? (
            <div className="space-y-1">
              <div id="section-core" className="scroll-mt-20 space-y-3 pb-3">
                <ImageSources store={photoStore} live={live} />
                <div className="grid grid-cols-2 gap-x-3 gap-y-3 lg:grid-cols-4">
                  <div className="col-span-2">
                    <NameField name={details.name} onName={setName} onPick={startFrom} error={errors.name} catalog={catalog} categories={categories} productId={productId} skus={variants.map((v) => v.sku)} slug={details.slug} />
                  </div>
                  <CategoryBrandFields details={details} onChange={editDetails} errors={errors} categories={categories} catalog={catalog} />
                  {hasOptions ? (
                    <p className="col-span-2 self-center text-sm text-muted">Price and stock are set per option under <button type="button" className="font-semibold text-navy underline" onClick={() => showSection("options")}>Options & specifications</button>.</p>
                  ) : (
                    <>
                      <PriceField v={single} e={optionErrors(single)} patch={patchVariant} />
                      <StockField v={single} e={optionErrors(single)} patch={patchVariant} required={mode === "new"} />
                    </>
                  )}
                  <AutoValue id="auto-sku" label="SKU" value={hasOptions ? `${variants.length} SKUs` : single.sku} />
                  <AutoValue id="auto-slug" label="Web address" value={details.slug ? `/${details.slug}` : ""} />
                  <div className="col-span-2"><DescriptionField value={details.description} onChange={(description) => editDetails({ description })} error={errors.description} /></div>
                  <div className="col-span-2"><KeyFeatureChips value={details.keyFeatures} onChange={(keyFeatures) => editDetails({ keyFeatures })} error={errors.keyFeatures} /></div>
                </div>
              </div>

              <Section id="options" title="Options & specifications" summary={sectionSummary.options} open={open.has("options")} onToggle={() => toggle("options")}>
                <label className="flex min-h-9 items-center gap-2 text-sm">
                  <input type="checkbox" className="size-4 accent-navy" checked={hasOptions} disabled={hasOptions && variants.length > 1}
                    onChange={(e) => { setHasOptions(e.target.checked); if (e.target.checked && variants.length === 1) editVariants((vs) => [...vs, newVariant(1, { price: vs[0]!.price, threshold: vs[0]!.threshold })]); }} />
                  This product comes in options{fields.length ? ` (${fields.join(", ").toLowerCase()})` : " (size, colour…)"}
                  {hasOptions && variants.length > 1 ? <span className="text-xs text-muted">Remove options to turn this off.</span> : null}
                </label>
                {hasOptions ? <OptionsList variants={variants} onChange={editVariants} onRemove={removeOption} newVariant={newVariant} errors={optionErrors} fields={fields} values={catalog.values[details.categoryId] ?? {}} /> : null}
                <SpecificationsField details={details} onChange={editDetails} errors={errors} />
              </Section>

              <Section id="more" title="More settings" summary={sectionSummary.more} open={open.has("more")} onToggle={() => toggle("more")}>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 sm:grid-cols-4">
                  <div className="col-span-2 sm:col-span-4"><WebAddressField details={details} onChange={editDetails} errors={errors} catalog={catalog} productId={productId} locked={slugTouched} onTouch={() => setSlugTouched(true)} /></div>
                  {!hasOptions ? <OptionExtras v={single} e={optionErrors(single)} patch={patchVariant} /> : null}
                  <ShippingFields details={details} onChange={editDetails} errors={errors} />
                </div>
              </Section>
            </div>
          ) : (
            <ReviewStep details={details} variants={variants} photos={photos} category={category} fix={showSection} />
          )}
        </div>
        {step === 1 ? <EditorPreview details={details} variants={variants} photos={photos} /> : null}
      </div>

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 border-t border-line-soft bg-surface/95 backdrop-blur lg:bottom-0 lg:-mx-6">
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 lg:px-6">
          {step === 1 ? (
            <>
              <Button type="button" variant="outline" onClick={() => router.push("/admin/products")}>Cancel</Button>
              {save.kind === "error" ? <p role="alert" className="ml-auto text-sm font-medium text-danger" data-testid="editor-save-error">{save.message}</p> : null}
              <Button type="button" className={save.kind === "error" ? undefined : "ml-auto"} onClick={review} disabled={saving} data-testid="editor-next">
                {saving ? <IconLoading aria-hidden className="animate-spin" /> : null}Next: Review & Publish<IconNext aria-hidden />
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

/** The two steps, side by side: number, name and a line that fills as the admin moves on. */
function Steps({ step, onSelect }: { step: number; onSelect: (n: number) => void }) {
  return (
    <nav aria-label="Product editor steps" className="mx-auto w-full max-w-2xl">
      <ol className="flex items-center gap-2 md:gap-3">
        {EDITOR_STEPS.map((name, i) => {
          const n = i + 1;
          const active = n === step;
          const done = n < step;
          return (
            <li key={name} className={cn("flex items-center gap-2 md:gap-3", i === 0 && "flex-1")} aria-current={active ? "step" : undefined}>
              <button type="button" onClick={() => onSelect(n)} className="flex shrink-0 items-center gap-2 rounded-md md:gap-2.5">
                <span className={cn("flex size-8 items-center justify-center rounded-full border-2 text-sm font-bold md:size-10 md:text-base",
                  active ? "border-accent bg-accent text-white" : done ? "border-navy bg-navy text-white" : "border-line-strong bg-surface text-navy")}>
                  {done ? <IconSelected aria-hidden className="size-5" strokeWidth={3} /> : n}
                </span>
                <span className={cn("text-sm font-semibold md:text-base", active ? "text-accent" : "text-navy")}>{name}<span className="sr-only">{done ? " (done)" : active ? " (current step)" : ""}</span></span>
              </button>
              {i === 0 ? (
                <span aria-hidden className="relative h-0.5 flex-1 bg-line">
                  <span className={cn("absolute inset-y-0 left-0 bg-accent", step > 1 ? "w-full" : "w-1/2")} />
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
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
