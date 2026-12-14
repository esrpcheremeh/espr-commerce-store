import { US_STATES, type UsStateCode } from "@/config/us-states";

/** [state, city, ZIP codes] for every city of the 50 states and D.C. (data/us-places.json). */
export type PlaceGroup = [state: string, city: string, zips: string[]];

export type PlaceSuggestion =
  | { kind: "state"; state: UsStateCode; label: string }
  | { kind: "city"; state: UsStateCode; city: string; zips: string[]; label: string }
  | { kind: "zip"; state: UsStateCode; city: string; zip: string; label: string };

const norm = (s: string) => s.toLowerCase().replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
const STATE_BY_NAME = new Map(US_STATES.map(([code, name]) => [norm(name), code]));
const STATE_CODES = new Set<string>(US_STATES.map(([code]) => code));
const stateName = (code: string) => US_STATES.find(([c]) => c === code)?.[1] ?? code;

/** "Philadelphia, PA" / "philadelphia pennsylvania" → city part and state code; the state only when clearly given. */
function splitState(q: string): { city: string; state?: UsStateCode } {
  const raw = q.trim();
  const comma = raw.lastIndexOf(",");
  if (comma > 0) {
    const tail = norm(raw.slice(comma + 1));
    const code = tail.toUpperCase();
    const state = STATE_CODES.has(code) ? (code as UsStateCode) : STATE_BY_NAME.get(tail);
    if (state) return { city: norm(raw.slice(0, comma)), state };
    return { city: norm(raw.slice(0, comma)) };
  }
  const words = norm(raw).split(" ");
  for (const n of [2, 1]) {
    if (words.length <= n) continue;
    const tail = words.slice(-n).join(" ");
    const state = (n === 1 && STATE_CODES.has(tail.toUpperCase()) ? tail.toUpperCase() : STATE_BY_NAME.get(tail)) as UsStateCode | undefined;
    if (state) return { city: words.slice(0, -n).join(" "), state };
  }
  return { city: norm(raw) };
}

/**
 * Suggestions for what the customer has typed so far, best first: digits → ZIP codes (that city's
 * first when a city is chosen); letters → states, then cities that start with the text (larger
 * cities, by number of ZIP codes, first), then cities with a word that starts with it.
 */
export function suggestPlaces(groups: readonly PlaceGroup[], query: string, opts: { state?: string; city?: string; limit?: number } = {}): PlaceSuggestion[] {
  const limit = Math.min(Math.max(opts.limit ?? 8, 1), 20);
  const q = query.trim();
  if (!q) return [];

  if (/^\d{1,5}$/.test(q)) {
    const chosen = opts.city && opts.state ? norm(opts.city) : null;
    const hits: { g: PlaceGroup; zip: string; own: boolean }[] = [];
    for (const g of groups) {
      const own = chosen !== null && g[0] === opts.state && norm(g[1]) === chosen;
      for (const zip of g[2]) if (zip.startsWith(q)) hits.push({ g, zip, own });
    }
    hits.sort((a, b) => Number(b.own) - Number(a.own) || a.zip.localeCompare(b.zip));
    return hits.slice(0, limit).map(({ g, zip }) => ({ kind: "zip", state: g[0] as UsStateCode, city: g[1], zip, label: `${zip} · ${g[1]}, ${g[0]}` }));
  }

  if (q.length > 60) return [];
  const { city, state: typedState } = splitState(q);
  const state = typedState ?? (opts.state && STATE_CODES.has(opts.state) ? (opts.state as UsStateCode) : undefined);
  const out: PlaceSuggestion[] = [];

  // States whose name or code starts with what was typed (not once a state is part of the text).
  if (!typedState && city) {
    for (const [code, name] of US_STATES) {
      if (norm(name).startsWith(city) || (city.length === 2 && code.toLowerCase() === city)) out.push({ kind: "state", state: code, label: name });
    }
    out.splice(2);
  }
  if (!city) return out;

  const prefix: PlaceGroup[] = [];
  const word: PlaceGroup[] = [];
  for (const g of groups) {
    if (state && g[0] !== state) continue;
    const name = norm(g[1]);
    if (name.startsWith(city)) prefix.push(g);
    else if (name.includes(` ${city}`)) word.push(g);
  }
  const bySize = (a: PlaceGroup, b: PlaceGroup) => b[2].length - a[2].length || a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]);
  for (const g of [...prefix.sort(bySize), ...word.sort(bySize)]) {
    if (out.length >= limit) break;
    out.push({ kind: "city", state: g[0] as UsStateCode, city: g[1], zips: g[2], label: `${g[1]}, ${g[0]}` });
  }
  return out.slice(0, limit);
}

/** Screen-reader friendly description of a suggestion ("Philadelphia, Pennsylvania"). */
export function describePlace(s: PlaceSuggestion): string {
  if (s.kind === "state") return `${s.label} (state)`;
  if (s.kind === "city") return `${s.city}, ${stateName(s.state)}`;
  return `${s.zip}, ${s.city}, ${stateName(s.state)}`;
}

export type PlaceCheck =
  /** The ZIP code belongs to this city and state. */
  | { status: "match" }
  /** The ZIP code exists but belongs elsewhere: suggest the place it belongs to. */
  | { status: "mismatch"; city: string; state: UsStateCode }
  /** Not in the reference list (new, PO-box-only or unique ZIP codes): accepted, nothing claimed. */
  | { status: "unknown" };

/**
 * Does this ZIP code belong to this city and state (data/us-places.json)? A city name that differs
 * only in case or punctuation matches; a ZIP code used by several cities matches any of them. The
 * reference list is not exhaustive, so an unknown ZIP code is never treated as wrong.
 */
export function checkPlace(groups: readonly PlaceGroup[], place: { city: string; state: string; zip: string }): PlaceCheck {
  const zip = place.zip.replace(/\D/g, "").slice(0, 5);
  if (zip.length !== 5) return { status: "unknown" };
  const owners = groups.filter((g) => g[2].includes(zip));
  if (!owners.length) return { status: "unknown" };
  const city = norm(place.city);
  if (owners.some((g) => g[0] === place.state && norm(g[1]) === city)) return { status: "match" };
  const best = owners.find((g) => g[0] === place.state) ?? owners[0]!;
  return { status: "mismatch", city: best[1], state: best[0] as UsStateCode };
}
