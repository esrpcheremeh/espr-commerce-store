export type DonutSlice = { key: string; label: string; value: number; display: string };

/** Largest `max` slices in order; the rest folded into "Other" (a fifth slice is kept rather than folded alone). */
export function foldSlices(slices: DonutSlice[], max = 4, formatOther: (v: number) => string): DonutSlice[] {
  const sorted = [...slices].filter((s) => s.value > 0).sort((a, b) => b.value - a.value);
  if (sorted.length <= max + 1) return sorted;
  const rest = sorted.slice(max).reduce((s, x) => s + x.value, 0);
  return [...sorted.slice(0, max), { key: "other", label: "Other", value: rest, display: formatOther(rest) }];
}
