"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { StepNav, StepProgress } from "@/components/shared/steps";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { IconLoading, IconSave } from "@/components/ui/icons";
import { MARKET } from "@/config/market";
import { SITE } from "@/config/site";
import { DetailsSchema, issuesToErrors, variantErrors, type FieldErrors, type ProductDetails, type VariantDraft } from "../product-schema";
import { makeSku, nextProductNumber, skuPrefix } from "../product-codes";
import { fieldsFor } from "../category-fields";
import { saveProductDraft, setProductStatus, type ProductSaveResult } from "../admin-actions";
import type { EditorCatalog } from "../server/admin-catalog";
import { ProductPhotos, type AdminPhoto } from "./product-photos";
import { DetailsStep } from "./product-editor-details";
import { PricingStep } from "./product-editor-pricing";
import { ReviewStep } from "./product-editor-review";

export const EDITOR_STEPS = ["Product", "Media", "Pricing & Stock", "Review"] as const;
const NEXT_LABELS = ["Next: Add Media", "Next: Pricing & Stock", "Next: Review"] as const;
const LOCAL_KEY = "hc:product-editor:new";
const AUTOSAVE_MS = 1200;

export type EditorCategory = { id: string; name: string; slug: string };
export type ProductStatus = "draft" | "active" | "archived";
type SaveState = { kind: "idle" | "saving" | "saved" | "local" | "error"; message?: string; at?: number };

const noSubscribe = () => () => {};
let localCache: { raw: string | null; value: ProductDetails | null } = { raw: null, value: null };
function readLocal(): ProductDetails | null {
  let raw: string | null = null;
  try { raw = sessionStorage.getItem(LOCAL_KEY); } catch { /* storage unavailable */ }
  if (raw !== localCache.raw) {
    let value: ProductDetails | null = null;
    try { const d = raw ? (JSON.parse(raw) as { details?: ProductDetails }).details : undefined; value = d?.name ? d : null; } catch { /* unreadable */ }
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
 * Add / Edit product: one editor in four steps (Product, Media, Pricing & Stock, Review) for every
 * screen size. Changes autosave as a draft (to this device until the product exists, then to the
 * catalogue); publishing is a separate, explicit action. Everything shown comes from the database
 * or from what the admin typed: no specs, prices or stock are invented.
 */
export function ProductEditor(props: {
  mode: "new" | "edit"; live: boolean; productId?: string; status: ProductStatus; initialStep: number;
  details: ProductDetails; variants: VariantDraft[]; photos: AdminPhoto[];
  categories: EditorCategory[]; catalog: EditorCatalog;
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
  const [status, setStatus] = useState<ProductStatus>(props.status);
  const [step, setStep] = useState(mode === "new" ? 1 : Math.min(4, Math.max(1, props.initialStep)));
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
    // Products saved before this editor may have no option yet: start one so step 3 is never empty.
    if (n === 3 && variants.length === 0) setVariants([newVariant(0)]);
    setStep(n);
    if (productId) window.history.replaceState(null, "", `/admin/products/${productId}/edit?step=${n}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const stepValid = (n: number) => n === 1 ? !Object.keys(detailErrors).length : n === 3 ? variants.length > 0 && variants.every((v) => !Object.keys(variantErrors(v)).length) : true;

  async function next() {
    setAttempted((a) => new Set(a).add(step));
    if (!stepValid(step)) return;
    if (!live) { if (mode === "edit") goTo(step + 1); return; }
    if (step === 1 || step === 3) {
      const r = await runSave(step === 3);
      if (!r?.id) return;
      if (mode === "new") {
        clearLocal();
        router.replace(`/admin/products/${r.id}/edit?step=2&created=1`);
        return;
      }
      // Step 1 only needs the product saved; step 3 needs every option saved.
      if (r.fieldErrors || (step === 3 && !r.ok)) return;
    }
    goTo(step + 1);
  }

  async function saveDraftNow() {
    setAttempted((a) => new Set(a).add(1));
    if (Object.keys(detailErrors).length) { goTo(1); return; }
    const r = await runSave(true);
    if (mode === "new" && r?.id) {
      clearLocal();
      router.replace(`/admin/products/${r.id}/edit?step=1&created=1`);
    }
  }

  const changeStatus = (to: ProductStatus) => startBusy(async () => {
    if (!productId) return;
    if (dirty.current || inFlight.current) await runSave(true);
    const r = await setProductStatus(productId, to);
    setStatusMsg(r);
    if (r.ok) setStatus(to);
  });

  const show = (n: number) => attempted.has(n);
  const errors = { ...(show(1) ? detailErrors : {}), ...serverErrors.fields };
  const optionErrors = (v: VariantDraft): FieldErrors => (show(3) ? { ...variantErrors(v), ...serverErrors.variants[v.key] } : {});
  const saving = save.kind === "saving";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted">
          {saving ? "Saving…" : save.kind === "saved" ? `Draft saved ${new Date(save.at!).toLocaleTimeString(MARKET.lang, { hour: "numeric", minute: "2-digit", timeZone: MARKET.timeZone })}` : save.kind === "local" ? "Saved on this device" : save.kind === "error" ? <span className="font-medium text-danger">{save.message}</span> : status === "active" ? "In the store" : status === "archived" ? "Archived" : "Draft: hidden from the store"}
        </p>
        <Button type="button" variant="outline" onClick={saveDraftNow} disabled={saving || !live}>
          {saving ? <IconLoading aria-hidden className="animate-spin" /> : <IconSave aria-hidden />} Save as Draft
        </Button>
      </div>

      {offerRestore ? (
        <Notice tone="info">
          You have an unsaved product{stored.name ? `: ${stored.name}` : ""}.{" "}
          <button type="button" className="font-semibold underline" onClick={() => { setDetails({ ...props.details, ...stored }); setLocalHandled(true); }}>Restore it</button>{" or "}
          <button type="button" className="font-semibold underline" onClick={() => { clearLocal(); setLocalHandled(true); }}>start over</button>
        </Notice>
      ) : null}

      <StepProgress steps={EDITOR_STEPS} current={step} label="Product editor steps" onSelect={mode === "edit" ? goTo : undefined} reachable={mode === "edit" ? 4 : 0} />

      <Card>
        <CardContent className="space-y-5 p-4 md:p-6">
          {step === 1 ? (
            <DetailsStep details={details} onChange={editDetails} errors={errors} categories={categories} catalog={catalog} productId={productId} slugLocked={mode === "edit"} fields={fields} variants={variants} />
          ) : step === 2 && productId ? (
            <ProductPhotos productId={productId} photos={photos} onChange={setPhotos} />
          ) : step === 3 ? (
            <PricingStep variants={variants} onChange={editVariants} onRemove={(v) => { if (v.id) setRemoved((r) => [...r, v.id!]); editVariants((vs) => vs.filter((x) => x.key !== v.key)); }} newVariant={newVariant} errors={optionErrors} fields={fields} values={catalog.values[details.categoryId] ?? {}} />
          ) : step === 4 ? (
            <ReviewStep details={details} variants={variants} photos={photos.filter((p) => !p.uploading)} category={category} status={status} busy={busy} onStatus={changeStatus} message={statusMsg} goTo={goTo} live={live} />
          ) : null}
        </CardContent>
      </Card>

      {step < 4 ? (
        step > 1
          ? <StepNav nextLabel={NEXT_LABELS[step - 1]} onNext={next} busy={saving} nextTestId="editor-next" onBack={() => goTo(step - 1)} />
          : <StepNav nextLabel={NEXT_LABELS[0]} onNext={next} busy={saving} disabled={!live && mode === "new"} nextTestId="editor-next" />
      ) : (
        <StepNav nextLabel="Done" onNext={() => router.push("/admin/products")} onBack={() => goTo(3)} />
      )}
    </div>
  );
}
