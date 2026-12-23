// Product search matching (DESIGN_SYSTEM.md "Search"). Pure functions shared by the search results
// page and the as-you-type suggestions, so both always agree.
import type { CatalogProduct } from "./types";
import { plainText } from "./rich-text";

/** Shopper words mapped to the words the catalogue uses. Keys and values are normalised, singular. */
const SYNONYMS: Record<string, string[]> = {
  tv: ["television", "telly", "smart tv"],
  television: ["tv"],
  earbud: ["earphone", "earpod", "bud", "in ear", "airpod"],
  headphone: ["headset", "over ear", "can"],
  charger: ["adapter", "plug", "charging", "brick", "wall charger"],
  cable: ["cord", "wire", "lead"],
  "power bank": ["powerbank", "battery pack", "portable charger", "power pack"],
  speaker: ["boombox", "bluetooth speaker"],
  soundbar: ["sound bar", "home theater", "home theatre"],
  "surge protector": ["power strip", "extension", "extension cord", "outlet", "socket", "surge"],
  mount: ["bracket", "wall mount", "stand"],
  "usb c": ["usbc", "type c", "typec"],
  anc: ["noise cancelling", "noise canceling"],
  wireless: ["bluetooth", "cordless"],
};

/** Lower-case, strip accents and punctuation (keeps letters, digits and spaces). */
export function normaliseText(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Very light English stemming for product words: cables → cable, batteries → battery, tvs → tv. */
export function stem(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:ch|sh|x|ss)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 2 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

/** Levenshtein distance, stopping early once it exceeds `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length]!;
}

/** Typos tolerated for a term: none under 4 letters, one up to 6, two from 7. */
function typoAllowance(term: string): number {
  return term.length < 4 ? 0 : term.length < 7 ? 1 : 2;
}

type Field = { words: string[]; text: string; compact: string };

function field(raw: string): Field {
  const text = normaliseText(raw);
  return { text, words: text.split(" ").filter(Boolean).map(stem), compact: text.replace(/ /g, "") };
}

/** Searchable fields of a product, built once per product. */
export type SearchIndex = { name: Field; meta: Field; desc: Field; /** Name and category words without the brand, for one-letter input. */ initials: Field };

export function indexProduct(p: CatalogProduct): SearchIndex {
  const variants = p.variants.map((v) => `${v.name} ${v.sku} ${Object.values(v.attributes ?? {}).join(" ")}`).join(" ");
  return {
    name: field(p.name),
    meta: field(`${p.brand ?? ""} ${p.categoryName} ${variants}`),
    desc: field(plainText(p.description ?? "")),
    initials: field(`${p.name} ${p.categoryName}`.replace(new RegExp(`\\b${escapeRe(p.brand ?? "")}\\b`, "gi"), " ")),
  };
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") || "(?!)";
}

/** Score of one search term (or phrase) in one field: 0 = no match. */
function matchField(f: Field, term: string, single: boolean): number {
  if (!term) return 0;
  const t = stem(term);
  if (f.words.some((w) => w === t)) return 3;
  if (f.words.some((w) => w.startsWith(t))) return 2.5;
  if (single) return 0; // one letter: word starts only
  if (term.includes(" ") ? f.text.includes(term) || f.compact.includes(term.replace(/ /g, "")) : f.text.includes(term) || f.compact.includes(term)) return 2;
  const max = typoAllowance(t);
  if (max && f.words.some((w) => editDistance(w, t, max) <= max || (w.length > t.length && editDistance(w.slice(0, t.length), t, max) <= max))) return 1;
  return 0;
}

/** Alternatives for a term: itself plus its synonyms (both directions). */
function alternatives(term: string): string[] {
  const t = stem(term);
  const out = new Set([term]);
  for (const [key, values] of Object.entries(SYNONYMS)) {
    if (key === t || key === term || values.includes(t) || values.includes(term)) {
      out.add(key);
      values.forEach((v) => out.add(v));
    }
  }
  return [...out];
}

const WEIGHT = { name: 4, meta: 2, desc: 1 } as const;

/**
 * Relevance of a product for a query: every word must match somewhere (name, brand, category,
 * options, SKU or description), allowing plurals, small typos and common shopper synonyms.
 * Whole-query name prefixes rank highest. 0 = no match.
 */
export function scoreSearch(index: SearchIndex, query: string): number {
  const q = normaliseText(query);
  if (!q) return 1;
  const terms = q.split(" ");
  const single = q.length === 1;
  // One letter: words of the name or category that start with it (the brand name aside), nothing else.
  if (single) return matchField(index.initials, q, true) ? (index.name.words[1]?.startsWith(q) ? 12 : 8) : 0;
  let score = index.name.text.startsWith(q) ? 6 : 0;
  // Two shopper words that are one catalogue word ("power bank" vs "powerbank", "sound bar") still match.
  for (let i = 0; i < terms.length; i++) {
    const s = bestScore(index, terms[i]!, single);
    if (s) { score += s; continue; }
    const next = terms[i + 1];
    const joined = next ? Math.max(bestScore(index, `${terms[i]} ${next}`, false), bestScore(index, `${terms[i]}${next}`, false)) : 0;
    if (!joined) return 0;
    score += joined * 2;
    i++;
  }
  return score;
}

function bestScore(index: SearchIndex, term: string, single: boolean): number {
  let best = 0;
  for (const alt of alternatives(term)) {
    const direct = alt === term ? 1 : 0.8; // synonyms rank just below the shopper's own word
    for (const key of ["name", "meta", "desc"] as const) {
      const s = matchField(index[key], alt, single) * WEIGHT[key] * direct;
      if (s > best) best = s;
    }
  }
  return best;
}

/** Character ranges of `text` matching the query words, for highlighting suggestions. */
export function highlightRanges(text: string, query: string): [number, number][] {
  const terms = normaliseText(query).split(" ").filter(Boolean);
  if (!terms.length) return [];
  const lower = text.toLowerCase();
  const ranges: [number, number][] = [];
  const re = /[A-Za-z0-9]+/g;
  for (let m = re.exec(lower); m; m = re.exec(lower)) {
    const word = m[0];
    const t = terms.find((term) => word.startsWith(term) || (term.length > 1 && word.includes(term)));
    if (!t) continue;
    const at = word.indexOf(t);
    ranges.push([m.index + at, m.index + at + t.length]);
  }
  return ranges;
}
