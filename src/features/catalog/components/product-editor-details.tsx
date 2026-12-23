"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Combobox, filterOptions } from "@/components/ui/combobox";
import { FieldError, FieldHint, Label } from "@/components/ui/input";
import { IconBold, IconBulletList, IconClose, IconCopy, IconIncrease, IconItalic, IconLink, IconNumberedList, IconSelected, IconSuccess, IconUnderline } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { findDuplicates, uniqueSlug, type CatalogEntry } from "../product-codes";
import type { FieldErrors, ProductDetails } from "../product-schema";
import type { EditorCatalog } from "../server/admin-catalog";
import type { EditorCategory } from "./product-editor";

type Patch = (patch: Partial<ProductDetails>) => void;
const aria = (errors: FieldErrors, k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-error` : undefined });
const message = (errors: FieldErrors, k: string, hint?: React.ReactNode) => errors[k] ? <FieldError id={`${k}-error`}>{errors[k]}</FieldError> : hint ? <FieldHint>{hint}</FieldHint> : null;

/** Category and brand: searchable lists from the catalogue (a new brand can be typed). */
export function CategoryBrandFields({ details, onChange, errors, categories, catalog }: {
  details: ProductDetails; onChange: Patch; errors: FieldErrors; categories: EditorCategory[]; catalog: EditorCatalog;
}) {
  const [categoryText, setCategoryText] = useState<string | null>(null);
  const categoryName = categories.find((c) => c.id === details.categoryId)?.name ?? "";
  const categoryItems = filterOptions(categories, categoryText ?? "", (c) => c.name, 20);
  const brandItems = filterOptions(catalog.brands, details.brand, (b) => b, 8).filter((b) => b !== details.brand);
  return (
    <>
      <div>
        <Label htmlFor="categoryId">Category <Req /></Label>
        <Combobox
          id="categoryId" value={categoryText ?? categoryName} placeholder="Search categories" {...aria(errors, "categoryId")}
          onChange={setCategoryText} items={categoryItems} emptyText="No category matches"
          onPick={(c) => { onChange({ categoryId: c.id }); setCategoryText(null); }}
          onBlur={() => setCategoryText(null)}
          itemKey={(c) => c.id} itemLabel={(c) => c.name}
        />
        {message(errors, "categoryId")}
      </div>
      <div>
        <Label htmlFor="brand">Brand</Label>
        <Combobox id="brand" value={details.brand} onChange={(brand) => onChange({ brand })} items={brandItems} onPick={(brand) => onChange({ brand })} itemKey={(b) => b} itemLabel={(b) => b} maxLength={80} placeholder="Search or type a brand" {...aria(errors, "brand")} />
        {message(errors, "brand")}
      </div>
    </>
  );
}

/** Web address: made from the name and kept unique until the admin changes it (locked once saved). */
export function WebAddressField({ details, onChange, errors, catalog, productId, locked, onTouch }: {
  details: ProductDetails; onChange: Patch; errors: FieldErrors; catalog: EditorCatalog; productId?: string;
  /** Changed by hand (or saved before): it no longer follows the name. */
  locked: boolean; onTouch: () => void;
}) {
  const taken = useMemo(() => new Set(catalog.entries.filter((e) => e.id !== productId).map((e) => e.slug)), [catalog.entries, productId]);
  return (
    <div>
      <Label htmlFor="slug">Web address</Label>
      <div className="flex items-center rounded-md border border-line-strong bg-canvas focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-navy aria-[invalid=true]:border-danger" aria-invalid={!!errors.slug}>
        <span className="shrink-0 pl-3 text-sm text-muted">/products/</span>
        <input
          id="slug" value={details.slug} maxLength={80} {...aria(errors, "slug")}
          onChange={(e) => { onTouch(); onChange({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }); }}
          onBlur={() => { if (!details.slug) onChange({ slug: uniqueSlug(details.name, taken) }); }}
          className="h-11 min-w-0 flex-1 rounded-r-md bg-surface px-2 text-base text-ink outline-none md:text-sm"
        />
      </div>
      {message(errors, "slug", locked && productId ? "Changing it breaks old links." : undefined)}
    </div>
  );
}

/** Required-field marker (the label is also checked on Review). */
export function Req() {
  return <span aria-hidden className="text-accent">*</span>;
}

const REASON = { sku: "same SKU", slug: "same URL", name: "same name", similar: "similar name" } as const;

/** Product name: searches the catalogue as it is typed (picking one copies its brand and category). */
export function NameField({ name, onName, onPick, error, catalog, categories, productId, skus, slug }: {
  name: string; onName: (name: string) => void; onPick: (e: CatalogEntry) => void; error?: string;
  catalog: EditorCatalog; categories: EditorCategory[]; productId?: string; skus: string[]; slug: string;
}) {
  const others = catalog.entries.filter((e) => e.id !== productId);
  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name ?? "";
  const items = name.trim().length >= 2 ? filterOptions(others, name, (e) => e.name, 6).filter((e) => e.name !== name) : [];
  const duplicates = findDuplicates({ id: productId, name, slug, skus }, others);
  return (
    <div>
      <Label htmlFor="name">Product name <Req /></Label>
      <Combobox
        id="name" value={name} onChange={onName} items={items} onPick={onPick} maxLength={160} placeholder="e.g. 55-inch 4K UHD Smart TV"
        aria-invalid={!!error} aria-describedby={error ? "name-error" : duplicates.length ? "name-duplicate" : undefined}
        itemKey={(e) => e.id} itemLabel={(e) => `${e.name}, ${categoryName(e.categoryId) || "no category"}`}
        renderItem={(e) => <span className="flex min-w-0 flex-1 items-center justify-between gap-3"><span className="truncate">{e.name}</span><span className="shrink-0 text-xs text-muted">{categoryName(e.categoryId)}{e.status !== "active" ? ` · ${e.status}` : ""}</span></span>}
      />
      {error ? <FieldError id="name-error">{error}</FieldError> : duplicates.length ? (
        <p id="name-duplicate" className="mt-1 text-xs text-warning">
          Possible duplicate:{" "}
          {duplicates.map((d, i) => <span key={d.entry.id}>{i ? ", " : ""}<Link href={`/admin/products/${d.entry.id}/edit`} className="font-semibold underline">{d.entry.name}</Link> ({REASON[d.reason]})</span>)}
        </p>
      ) : null}
    </div>
  );
}

/** A value made automatically (SKU, web address): shown with a copy button; changed under "More settings". */
export function AutoValue({ id, label, value }: { id: string; label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => { void navigator.clipboard?.writeText(value).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); }, () => {}); };
  return (
    <div className="min-w-0">
      <p id={`${id}-label`} className="mb-1.5 text-sm font-medium text-navy">{label} <span className="font-normal text-muted">(auto)</span></p>
      <div className="flex h-11 items-center rounded-md border border-line-soft bg-canvas pl-3">
        <span id={id} className="min-w-0 flex-1 truncate text-sm text-ink">{value || "—"}</span>
        <button type="button" onClick={copy} disabled={!value} aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`} title="Copy"
          className="flex size-10 shrink-0 items-center justify-center rounded-md text-muted hover:text-navy disabled:opacity-40">
          {copied ? <IconSuccess aria-hidden className="size-4 text-success" /> : <IconCopy aria-hidden className="size-4" />}
        </button>
      </div>
    </div>
  );
}

type Wrap = { before: string; after: string } | { line: "- " | "1. " } | { link: true };
const TOOLS: { label: string; Icon: typeof IconBold; wrap: Wrap }[] = [
  { label: "Bold", Icon: IconBold, wrap: { before: "**", after: "**" } },
  { label: "Italic", Icon: IconItalic, wrap: { before: "*", after: "*" } },
  { label: "Underline", Icon: IconUnderline, wrap: { before: "++", after: "++" } },
  { label: "Bulleted list", Icon: IconBulletList, wrap: { line: "- " } },
  { label: "Numbered list", Icon: IconNumberedList, wrap: { line: "1. " } },
  { label: "Link", Icon: IconLink, wrap: { link: true } },
];

/**
 * Description with a small formatting bar. The text stays plain with light marks (**bold**, *italic*,
 * ++underline++, "- " lists, [text](link)); the store shows them formatted, never as raw HTML.
 */
export function DescriptionField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const apply = (wrap: Wrap) => {
    const el = area.current;
    if (!el) return;
    const [a, b] = [el.selectionStart, el.selectionEnd];
    const sel = value.slice(a, b);
    let next: string, from: number, to: number;
    if ("line" in wrap) {
      const start = value.lastIndexOf("\n", a - 1) + 1;
      const block = value.slice(start, b);
      const lines = block.split("\n").map((l, i) => (wrap.line === "1. " ? `${i + 1}. ` : "- ") + l.replace(/^(?:[-•*]|\d+[.)])\s+/, ""));
      const out = lines.join("\n");
      next = value.slice(0, start) + out + value.slice(b);
      from = start; to = start + out.length;
    } else if ("link" in wrap) {
      const text = sel || "link text";
      next = `${value.slice(0, a)}[${text}](https://)${value.slice(b)}`;
      from = a + text.length + 3; to = from + 8;
    } else {
      const text = sel || "text";
      next = value.slice(0, a) + wrap.before + text + wrap.after + value.slice(b);
      from = a + wrap.before.length; to = from + text.length;
    }
    onChange(next.slice(0, 4000));
    window.requestAnimationFrame(() => { el.focus(); el.setSelectionRange(from, to); });
  };
  return (
    <div>
      <Label htmlFor="description">Description</Label>
      <div className={cn("rounded-md border bg-surface focus-within:border-navy focus-within:ring-2 focus-within:ring-navy/15", error ? "border-danger" : "border-line-strong")}>
        <div role="toolbar" aria-label="Formatting" aria-controls="description" className="flex items-center gap-0.5 border-b border-line-soft px-1.5 py-1">
          {TOOLS.map((t) => (
            <button key={t.label} type="button" aria-label={t.label} title={t.label} onMouseDown={(e) => e.preventDefault()} onClick={() => apply(t.wrap)}
              className="flex size-8 items-center justify-center rounded text-ink hover:bg-canvas [&_svg]:size-4">
              <t.Icon aria-hidden />
            </button>
          ))}
          <span className="ml-auto pr-1 text-xs text-muted tabular-nums">{value.length}/4000</span>
        </div>
        <textarea
          ref={area} id="description" rows={3} maxLength={4000} value={value} onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error} aria-describedby={error ? "description-error" : undefined}
          className="block min-h-20 w-full resize-y rounded-b-md bg-transparent px-3 py-2 text-base text-ink outline-none md:text-sm"
        />
      </div>
      {error ? <FieldError id="description-error">{error}</FieldError> : null}
    </div>
  );
}

/** Key features as short chips; typed by the admin or read from the source page. */
export function KeyFeatureChips({ value, onChange, error }: { value: string[]; onChange: (v: string[]) => void; error?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const add = () => {
    const t = (draft ?? "").trim().slice(0, 150);
    if (t && !value.includes(t) && value.length < 8) onChange([...value, t]);
    setDraft(null);
  };
  const list = value.filter((f) => f.trim());
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-navy">Key features</legend>
      <ul aria-label="Key features" className="flex flex-wrap gap-1.5">
        {list.map((f, i) => (
          <li key={`${f}-${i}`} className="inline-flex max-w-full items-center gap-1 rounded-md border border-line-soft bg-surface py-1 pr-1 pl-2 text-xs font-medium text-ink">
            <IconSelected aria-hidden className="size-3.5 shrink-0 text-success" strokeWidth={3} />
            <span className="truncate">{f}</span>
            <button type="button" aria-label={`Remove ${f}`} onClick={() => onChange(value.filter((x) => x !== f))} className="flex size-6 shrink-0 items-center justify-center rounded text-muted hover:text-danger">
              <IconClose aria-hidden className="size-3.5" />
            </button>
          </li>
        ))}
        {draft !== null ? (
          <li className="flex min-w-48 flex-1 items-center gap-1">
            <label htmlFor="new-feature" className="sr-only">New key feature</label>
            <input id="new-feature" autoFocus value={draft} maxLength={150} placeholder="e.g. Smart TV (Wi-Fi)"
              onChange={(e) => setDraft(e.target.value)} onBlur={add}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); if (value.length < 7) window.setTimeout(() => setDraft(""), 0); } if (e.key === "Escape") setDraft(null); }}
              className="h-8 min-w-0 flex-1 rounded-md border border-line-strong px-2 text-base outline-none focus:border-navy md:text-sm" />
          </li>
        ) : null}
      </ul>
      {value.length < 8 && draft === null ? (
        <button type="button" onClick={() => setDraft("")} className="mt-1.5 inline-flex h-9 items-center gap-1.5 rounded-md border border-line-strong px-3 text-sm font-semibold text-navy hover:bg-canvas">
          <IconIncrease aria-hidden className="size-4" />Add feature
        </button>
      ) : null}
      {error ? <FieldError id="keyFeatures-error">{error}</FieldError> : null}
    </fieldset>
  );
}
