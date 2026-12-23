/** Specification rows as stored ([{name, value}]); anything else is ignored. */
export function specRows(raw: unknown): { name: string; value: string }[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((r) => (r && typeof r === "object" && typeof (r as { name?: unknown }).name === "string" && typeof (r as { value?: unknown }).value === "string"
    ? [{ name: (r as { name: string }).name, value: (r as { value: string }).value }] : []));
}
