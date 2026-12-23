/**
 * Suggests one of our categories from the words a source page uses (its category, breadcrumbs and
 * product name). Returns null when nothing matches well; the admin always chooses.
 */
export function suggestCategory<T extends { id: string; name: string; slug: string }>(categories: T[], hints: string[], name = ""): T | null {
  const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 2).map(stem);
  const hintWords = new Set(hints.flatMap(words));
  const nameWords = new Set(words(name));
  let best: { c: T; score: number } | null = null;
  for (const c of categories) {
    const own = [...new Set([...words(c.name), ...words(c.slug.replace(/-/g, " "))])];
    if (!own.length) continue;
    const score = own.reduce((s, w) => s + (hintWords.has(w) ? 2 : 0) + (nameWords.has(w) ? 1 : 0), 0) / own.length;
    if (score > 0 && (!best || score > best.score)) best = { c, score };
  }
  return best && best.score >= 0.5 ? best.c : null;
}

function stem(w: string): string {
  if (w.endsWith("ies") && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith("es") && /(ch|sh|x|ss)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss") && w.length > 3) return w.slice(0, -1);
  return w;
}
