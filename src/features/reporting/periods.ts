/**
 * Dashboard date ranges in US business days (the market's time zone), the matching previous period
 * for comparisons, growth percentages and the time-of-day greeting. Pure: tested in periods.test.ts.
 */
export const RANGE_DAYS = [7, 14, 30, 90] as const;
export type RangeDays = (typeof RANGE_DAYS)[number];
export const DEFAULT_RANGE: RangeDays = 14;

export function parseRange(value: string | undefined): RangeDays {
  const n = Number(value);
  return (RANGE_DAYS as readonly number[]).includes(n) ? (n as RangeDays) : DEFAULT_RANGE;
}

/** Today's date (YYYY-MM-DD) in a time zone. */
export function todayIn(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}

export type Period = { from: string; to: string; prevFrom: string; prevTo: string; days: RangeDays };

/** The last `days` business days ending today, and the same number of days before them. */
export function periodFor(days: RangeDays, today: string): Period {
  const from = addDays(today, -(days - 1));
  const prevTo = addDays(from, -1);
  return { from, to: today, prevFrom: addDays(prevTo, -(days - 1)), prevTo, days };
}

/** Every date from `from` to `to`, inclusive. */
export function datesBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/**
 * Percentage change from the previous period, rounded to a whole number. Null when there is nothing
 * to compare with (no previous figure), so the dashboard never shows an invented percentage.
 */
export function growth(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function growthLabel(pct: number): string {
  return `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct)}%`;
}

/** "Good morning" before noon, "Good afternoon" until 6pm, then "Good evening", in the time zone given. */
export function greeting(timeZone: string, now = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(now));
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

/** First name for the greeting; null when the profile has no name (the greeting then has none). */
export function firstName(fullName: string | null | undefined): string | null {
  const first = (fullName ?? "").trim().split(/\s+/)[0];
  return first ? first : null;
}
