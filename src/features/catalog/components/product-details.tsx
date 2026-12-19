import { Check } from "lucide-react";
import { optionGroups } from "../options";
import type { CatalogProduct } from "../types";

/** Description text; lines starting with "-", "•" or "*" become a checklist. */
export function Description({ text }: { text: string | null }) {
  if (!text?.trim()) return <p className="text-sm text-muted">The seller has not added a description yet. Ask us on WhatsApp and we will gladly help.</p>;
  const blocks: { bullets: boolean; lines: string[] }[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = /^[-•*]\s+/.test(line);
    const clean = line.replace(/^[-•*]\s+/, "");
    const last = blocks.at(-1);
    if (last && last.bullets === bullet && bullet) last.lines.push(clean);
    else blocks.push({ bullets: bullet, lines: [clean] });
  }
  return (
    <div className="max-w-3xl space-y-3 text-sm leading-relaxed text-ink md:text-base">
      {blocks.map((b, i) =>
        b.bullets ? (
          <ul key={i} className="space-y-2">
            {b.lines.map((l) => <li key={l} className="flex gap-2"><Check aria-hidden className="mt-1 size-4 shrink-0 text-success" />{l}</li>)}
          </ul>
        ) : (
          b.lines.map((l) => <p key={l}>{l}</p>)
        ),
      )}
    </div>
  );
}

/** Facts held in the database only: brand, category, options, SKUs and variant attributes. */
export function Specifications({ product }: { product: CatalogProduct }) {
  const groups = optionGroups(product.variants);
  const attrs = new Map<string, Set<string>>();
  for (const v of product.variants) for (const [k, val] of Object.entries(v.attributes)) attrs.set(k, (attrs.get(k) ?? new Set()).add(val));
  const rows: [string, string][] = [
    ...(product.brand ? [["Brand", product.brand] as [string, string]] : []),
    ["Category", product.categoryName],
    ...[...attrs].map(([k, vals]) => [k, [...vals].join(", ")] as [string, string]),
    ...(groups.length && !attrs.size ? [["Options", product.variants.map((v) => v.name).join(", ")] as [string, string]] : []),
    [product.variants.length > 1 ? "SKUs" : "SKU", product.variants.map((v) => v.sku).join(", ")],
  ];
  return (
    <dl className="max-w-3xl divide-y divide-line overflow-hidden rounded-lg border border-line text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[minmax(7rem,35%)_1fr] gap-3 px-4 py-3 odd:bg-canvas">
          <dt className="font-medium text-navy">{k}</dt>
          <dd className="min-w-0 break-words text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
