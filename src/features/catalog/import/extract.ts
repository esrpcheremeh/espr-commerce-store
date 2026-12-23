/**
 * Reads the product details a web page publishes for search engines and link previews:
 * schema.org Product / ProductGroup data (JSON-LD), Open Graph and product meta tags, then plain
 * page images as a last resort. Only what the page states is returned; nothing is guessed.
 */
export type ImportedPrice = { amount: string; currency: string };
export type ImportedVariant = { name: string; sku?: string; price?: ImportedPrice; attributes: Record<string, string>; image?: string };
export type ImportedProduct = {
  name?: string; brand?: string; description?: string; sku?: string; siteName?: string;
  images: string[]; specifications: { name: string; value: string }[];
  /** Category words the page gives (schema.org category, breadcrumbs); used only to suggest one of ours. */
  categoryHints: string[];
  price?: ImportedPrice; variants: ImportedVariant[];
};

type Node = Record<string, unknown>;
const MAX_IMAGES = 12;

export function extractProduct(html: string, pageUrl: string): ImportedProduct {
  const nodes = jsonLdNodes(html);
  const products = nodes.filter((n) => hasType(n, "ProductGroup") || hasType(n, "Product"));
  const main = products.find((n) => hasType(n, "ProductGroup")) ?? products[0];
  const meta = metaTags(html);
  const out: ImportedProduct = { images: [], specifications: [], categoryHints: [], variants: [] };

  out.name = clip(text(main?.name) ?? meta["og:title"] ?? meta["twitter:title"] ?? titleTag(html), 120);
  out.brand = clip(brandName(main?.brand) ?? meta["product:brand"] ?? meta["og:brand"], 80);
  out.description = clip(plain(text(main?.description) ?? meta["og:description"] ?? meta["description"] ?? ""), 4000) || undefined;
  out.sku = clip(text(main?.sku), 64);
  out.siteName = clip(meta["og:site_name"], 80);

  const images = [...list(main?.image).map(imageUrl), ...products.flatMap((p) => list(p.image).map(imageUrl)), ...metaAll(html, ["og:image", "og:image:secure_url", "twitter:image"])];
  if (!images.filter(Boolean).length) images.push(...linkImageSrc(html), ...pageImages(html));
  out.images = cleanImages(images, pageUrl);

  // Specifications: named facts the page publishes about the product.
  const specs: { name: string; value: string }[] = [];
  const fact = (name: string, v: unknown) => { const value = quantity(v) ?? text(v); if (value) specs.push({ name, value }); };
  if (main) {
    fact("Model", main.model ?? main.mpn);
    fact("Color", main.color);
    fact("Material", main.material);
    fact("Size", main.size);
    fact("Item weight", main.weight);
    fact("Width", main.width);
    fact("Height", main.height);
    fact("Depth", main.depth);
    fact("GTIN", main.gtin13 ?? main.gtin12 ?? main.gtin14 ?? main.gtin8 ?? main.gtin);
    for (const p of list(main.additionalProperty)) if (isNode(p)) fact(text(p.name) ?? "", p.value);
  }
  const seen = new Set<string>();
  out.specifications = specs
    .filter((s) => s.name && !seen.has(s.name.toLowerCase()) && seen.add(s.name.toLowerCase()))
    .slice(0, 30).map((s) => ({ name: clip(s.name, 60)!, value: clip(s.value, 200)! }));

  out.categoryHints = [
    ...list(main?.category).map(text), meta["product:category"],
    ...nodes.filter((n) => hasType(n, "BreadcrumbList")).flatMap((b) => list(b.itemListElement).map((i) => (isNode(i) ? text(i.name) ?? (isNode(i.item) ? text(i.item.name) : undefined) : undefined))),
  ].filter((x): x is string => !!x).map((x) => x.split(/\s*[>/|]\s*/)).flat().filter(Boolean).slice(0, 12);

  out.price = offerPrice(main?.offers) ?? (meta["product:price:amount"] ? price(meta["product:price:amount"], meta["product:price:currency"] ?? meta["og:price:currency"]) : undefined);

  // Options: ProductGroup.hasVariant (schema.org), named by what they vary by.
  const varies = list(main?.variesBy).map((v) => (text(v) ?? "").replace(/^https?:\/\/schema\.org\//, "").toLowerCase()).filter(Boolean);
  out.variants = list(main?.hasVariant).filter(isNode).slice(0, 20).map((v) => {
    const attributes: Record<string, string> = {};
    for (const key of ["color", "size", "material", "pattern"]) {
      const val = text(v[key]);
      if (val && (!varies.length || varies.includes(key))) attributes[key[0]!.toUpperCase() + key.slice(1)] = clip(val, 60)!;
    }
    for (const p of list(v.additionalProperty)) if (isNode(p) && text(p.name) && text(p.value)) attributes[clip(text(p.name), 40)!] = clip(text(p.value), 60)!;
    const img = cleanImages(list(v.image).map(imageUrl), pageUrl)[0];
    return { name: clip(Object.values(attributes).join(" / ") || text(v.name) || "Option", 80)!, sku: clip(text(v.sku), 64), price: offerPrice(v.offers), attributes, ...(img ? { image: img } : {}) };
  });
  return out;
}

// ---- JSON-LD ---------------------------------------------------------------------------------

function jsonLdNodes(html: string): Node[] {
  const out: Node[] = [];
  const walk = (v: unknown, depth: number) => {
    if (depth > 6) return;
    if (Array.isArray(v)) { for (const x of v) walk(x, depth + 1); return; }
    if (!isNode(v)) return;
    out.push(v);
    if (v["@graph"]) walk(v["@graph"], depth + 1);
    if (isNode(v.mainEntity)) walk(v.mainEntity, depth + 1);
  };
  for (const m of html.matchAll(/<script[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(m[1]!.trim()), 0); } catch { /* skip malformed blocks */ }
  }
  return out;
}

const isNode = (v: unknown): v is Node => !!v && typeof v === "object" && !Array.isArray(v);
const list = (v: unknown): unknown[] => (v === undefined || v === null ? [] : Array.isArray(v) ? v : [v]);
function hasType(n: Node, t: string): boolean {
  return list(n["@type"]).some((x) => typeof x === "string" && x.replace(/^https?:\/\/schema\.org\//, "") === t);
}
function text(v: unknown): string | undefined {
  if (typeof v === "string") { const s = decode(v).trim(); return s || undefined; }
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) return text(v[0]);
  if (isNode(v)) return text(v.name ?? v["@value"] ?? v.value);
  return undefined;
}
function brandName(v: unknown): string | undefined {
  return isNode(v) ? text(v.name) : text(v);
}
function imageUrl(v: unknown): string {
  if (typeof v === "string") return v;
  if (isNode(v)) return typeof v.url === "string" ? v.url : typeof v.contentUrl === "string" ? v.contentUrl : "";
  return "";
}
function quantity(v: unknown): string | undefined {
  if (!isNode(v) || v.value === undefined) return undefined;
  const unit = text(v.unitText) ?? UNIT_CODES[String(v.unitCode ?? "").toUpperCase()] ?? "";
  return `${text(v.value)}${unit ? ` ${unit}` : ""}`;
}
const UNIT_CODES: Record<string, string> = { LBR: "lb", KGM: "kg", GRM: "g", ONZ: "oz", INH: "in", CMT: "cm", MMT: "mm", MTR: "m", FOT: "ft" };

function price(amount: unknown, currency: unknown): ImportedPrice | undefined {
  const a = typeof amount === "number" ? amount.toString() : typeof amount === "string" ? amount.replace(/[^\d.]/g, "") : "";
  const c = typeof currency === "string" ? currency.trim().toUpperCase() : "";
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(a) || Number(a) <= 0 || !/^[A-Z]{3}$/.test(c)) return undefined;
  return { amount: Number(a).toFixed(2), currency: c };
}
function offerPrice(offers: unknown): ImportedPrice | undefined {
  for (const o of list(offers)) {
    if (!isNode(o)) continue;
    const p = price(o.price ?? o.lowPrice, o.priceCurrency) ?? (isNode(o.priceSpecification) ? price(o.priceSpecification.price, o.priceSpecification.priceCurrency) : undefined);
    if (p) return p;
  }
  return undefined;
}

// ---- Meta tags and images ---------------------------------------------------------------------

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g)) out[m[1]!.toLowerCase()] = decode(m[3] ?? m[4] ?? m[5] ?? "");
  return out;
}
function metaTags(html: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const key = (a.property ?? a.name ?? a.itemprop ?? "").toLowerCase();
    if (key && a.content && !(key in out)) out[key] = a.content.trim();
  }
  return out;
}
function metaAll(html: string, keys: string[]): string[] {
  return [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => attrs(m[0])).filter((a) => keys.includes((a.property ?? a.name ?? "").toLowerCase())).map((a) => a.content ?? "");
}
function linkImageSrc(html: string): string[] {
  return [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => attrs(m[0])).filter((a) => a.rel === "image_src").map((a) => a.href ?? "");
}
function pageImages(html: string): string[] {
  return [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => attrs(m[0]))
    .filter((a) => !(Number(a.width) > 0 && Number(a.width) < 200) && !/logo|icon|sprite|pixel|badge|avatar/i.test(`${a.src ?? ""} ${a.class ?? ""} ${a.alt ?? ""}`))
    .map((a) => a["data-src"] ?? a["data-old-hires"] ?? a.src ?? "").slice(0, 8);
}
function cleanImages(urls: string[], base: string): string[] {
  const out: string[] = [];
  for (const raw of urls) {
    if (!raw || raw.startsWith("data:")) continue;
    let u: URL;
    try { u = new URL(raw.trim(), base); } catch { continue; }
    if (u.protocol !== "https:" && u.protocol !== "http:") continue;
    if (/\.(svg|gif|ico)(\?|$)/i.test(u.pathname)) continue;
    u.hash = "";
    if (!out.includes(u.href)) out.push(u.href);
    if (out.length >= MAX_IMAGES) break;
  }
  return out;
}

// ---- Text -------------------------------------------------------------------------------------

function titleTag(html: string): string | undefined {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return m ? decode(m[1]!).replace(/\s+/g, " ").trim() || undefined : undefined;
}
/** HTML description to plain text: list items become "- " lines (the product page shows them as a checklist). */
function plain(s: string): string {
  return decode(s
    .replace(/<\s*li[^>]*>/gi, "\n- ").replace(/<\s*(br|\/p|\/div|\/h\d)[^>]*>/gi, "\n").replace(/<[^>]+>/g, ""))
    .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
}
function clip(s: string | undefined, max: number): string | undefined {
  if (!s) return undefined;
  const t = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
  return t ? (t.length > max ? t.slice(0, max).trimEnd() : t) : undefined;
}
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", reg: "®", trade: "™", copy: "©", deg: "°", times: "×", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", hellip: "…" };
function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") { const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}
