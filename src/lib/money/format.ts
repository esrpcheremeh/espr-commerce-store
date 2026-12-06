import { CURRENCY, LOCALE } from "@/config/locale";

/**
 * Money is stored as integer pesewas (1 GHS = 100 pesewas). Values may arrive from PostgreSQL as
 * number, bigint or numeric strings; never use floating point for arithmetic, only for display.
 */
export type Pesewas = number | bigint | string;

export function toPesewas(value: Pesewas): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") {
    if (!Number.isInteger(value)) throw new RangeError(`Pesewas must be an integer, got ${value}`);
    return BigInt(value);
  }
  const trimmed = value.trim();
  if (!/^-?\d+$/.test(trimmed)) throw new RangeError(`Invalid pesewas value: ${value}`);
  return BigInt(trimmed);
}

const formatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  currencyDisplay: "code",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format pesewas as Ghana cedis, e.g. 125050 -> "GHS 1,250.50" (code display, as in the approved designs). */
export function formatGhs(value: Pesewas): string {
  const p = toPesewas(value);
  const negative = p < 0n;
  const abs = negative ? -p : p;
  const cedis = abs / 100n;
  const rest = abs % 100n;
  // Format the integer part with grouping, then append exact pesewas: no float rounding.
  const parts = formatter.formatToParts(Number(cedis));
  const out = parts
    .map((part) => (part.type === "fraction" ? rest.toString().padStart(2, "0") : part.value))
    .join("");
  return negative ? `-${out}` : out;
}

/** Sum pesewas exactly. */
export function sumPesewas(values: Pesewas[]): bigint {
  return values.reduce<bigint>((acc, v) => acc + toPesewas(v), 0n);
}

/** Multiply a unit price by a quantity exactly. */
export function lineTotal(unit: Pesewas, quantity: number): bigint {
  if (!Number.isInteger(quantity) || quantity < 0) throw new RangeError("Quantity must be a non-negative integer");
  return toPesewas(unit) * BigInt(quantity);
}

/** Parse a cedi amount typed by staff ("1,250.5", "GH₵ 12") into integer pesewas; null if invalid. */
export function parseCedisToPesewas(input: string): bigint | null {
  const cleaned = input.replace(/GH₵|GHS|,|\s/gi, "");
  const m = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!m) return null;
  return BigInt(m[1]!) * 100n + BigInt((m[2] ?? "0").padEnd(2, "0"));
}
