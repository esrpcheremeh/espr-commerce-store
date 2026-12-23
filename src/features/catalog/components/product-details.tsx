import { Check } from "lucide-react";
import { parseRichText, type Inline } from "../rich-text";
import { optionGroups } from "../options";
import type { CatalogProduct } from "../types";
import { packageLabel, weightLabel } from "../shipping-units";

/** Key features as a checklist, then the description text; lines starting with "-", "•" or "*" become a checklist. */
export function Description({ text, features = [] }: { text: string | null; features?: string[] }) {
  const list = features.filter((f) => f.trim());
  if (list.length) {
    return (
      <div className="max-w-3xl space-y-4">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-navy md:text-base">Key features</h3>
          <ul className="space-y-2 text-sm leading-relaxed text-ink md:text-base">
            {list.map((f, i) => <li key={i} className="flex gap-2"><Check aria-hidden className="mt-1 size-4 shrink-0 text-success" />{f}</li>)}
          </ul>
        </div>
        {text?.trim() ? <Description text={text} /> : null}
      </div>
    );
  }
  if (!text?.trim()) return <p className="text-sm text-muted">The seller has not added a description yet. Ask us on WhatsApp and we will gladly help.</p>;
  return (
    <div className="max-w-3xl space-y-3 text-sm leading-relaxed text-ink md:text-base">
      {parseRichText(text).map((b, i) =>
        b.kind === "paragraph" ? <p key={i}><RichInline nodes={b.children} /></p>
        : b.kind === "bullets" ? (
          <ul key={i} className="space-y-2">
            {b.items.map((item, j) => <li key={j} className="flex gap-2"><Check aria-hidden className="mt-1 size-4 shrink-0 text-success" /><span><RichInline nodes={item} /></span></li>)}
          </ul>
        ) : (
          <ol key={i} className="list-decimal space-y-1.5 pl-5">
            {b.items.map((item, j) => <li key={j}><RichInline nodes={item} /></li>)}
          </ol>
        ),
      )}
    </div>
  );
}

/** Marks from the editor's toolbar, as elements only (no HTML is ever injected). */
function RichInline({ nodes }: { nodes: Inline[] }) {
  return nodes.map((n, i) =>
    n.kind === "text" ? <span key={i}>{n.text}</span>
    : n.kind === "bold" ? <strong key={i} className="font-semibold"><RichInline nodes={n.children} /></strong>
    : n.kind === "italic" ? <em key={i}><RichInline nodes={n.children} /></em>
    : n.kind === "underline" ? <span key={i} className="underline"><RichInline nodes={n.children} /></span>
    : n.kind === "link" ? <a key={i} href={n.href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-navy underline"><RichInline nodes={n.children} /></a>
    : null,
  );
}

/** Facts held in the database only: brand, category, the admin's specifications, options, SKUs, variant attributes and shipping size. */
export function Specifications({ product }: { product: CatalogProduct }) {
  const groups = optionGroups(product.variants);
  const attrs = new Map<string, Set<string>>();
  for (const v of product.variants) for (const [k, val] of Object.entries(v.attributes)) attrs.set(k, (attrs.get(k) ?? new Set()).add(val));
  const rows: [string, string][] = [
    ...(product.brand ? [["Brand", product.brand] as [string, string]] : []),
    ["Category", product.categoryName],
    ...(product.specifications ?? []).filter((s) => s.name.trim() && s.value.trim()).map((s) => [s.name, s.value] as [string, string]),
    ...[...attrs].map(([k, vals]) => [k, [...vals].join(", ")] as [string, string]),
    ...(groups.length && !attrs.size ? [["Options", product.variants.map((v) => v.name).join(", ")] as [string, string]] : []),
    [product.variants.length > 1 ? "SKUs" : "SKU", product.variants.map((v) => v.sku).join(", ")],
  ];
  const weight = weightLabel(product.shipping?.weightGrams);
  const size = packageLabel(product.shipping?.lengthMm, product.shipping?.widthMm, product.shipping?.heightMm);
  if (weight) rows.push(["Shipping weight", weight]);
  if (size) rows.push(["Package size", size]);
  return (
    <dl className="max-w-3xl divide-y divide-line overflow-hidden rounded-lg border border-line text-sm">
      {rows.map(([k, v]) => (
        <div key={`${k}-${v}`} className="grid grid-cols-[minmax(7rem,35%)_1fr] gap-3 px-4 py-3 odd:bg-canvas">
          <dt className="font-medium text-navy">{k}</dt>
          <dd className="min-w-0 break-words text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
