import { MARKET, type Market } from "@/config/market";

/**
 * Money is stored as integer minor units: pesewas for GHS, cents for USD (both 1/100). The
 * database columns keep the historical `_pesewas` name. Values may arrive from PostgreSQL as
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

type MoneyFormat = Pick<Market, "lang" | "currency" | "currencyDisplay">;

const formatters = new Map<string, Intl.NumberFormat>();
function formatterFor({ lang, currency, currencyDisplay }: MoneyFormat): Intl.NumberFormat {
  const key = `${lang}|${currency}|${currencyDisplay}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(lang, { style: "currency", currency, currencyDisplay, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    formatters.set(key, f);
  }
  return f;
}

/** Format minor units in a market's currency exactly, e.g. 125050 → "GHS 1,250.50" or "$1,250.50". */
export function formatMinor(value: Pesewas, market: MoneyFormat): string {
  const p = toPesewas(value);
  const negative = p < 0n;
  const abs = negative ? -p : p;
  const major = abs / 100n;
  const rest = abs % 100n;
  // Format the integer part with grouping, then append the exact minor units: no float rounding.
  const parts = formatterFor(market).formatToParts(Number(major));
  const out = parts
    .map((part) => (part.type === "fraction" ? rest.toString().padStart(2, "0") : part.value))
    .join("");
  return negative ? `-${out}` : out;
}

/** Format minor units in the active market's currency ("GHS 1,250.50" in Ghana, as in the approved designs). */
export function formatMoney(value: Pesewas): string {
  return formatMinor(value, MARKET);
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

/** Parse an amount typed by staff ("1,250.5", "GH₵ 12", "$12.99") into integer minor units; null if invalid. */
export function parseMoneyToMinor(input: string): bigint | null {
  const cleaned = input.replace(/GH₵|GHS|US\$|USD|\$|,|\s/gi, "");
  const m = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!m) return null;
  return BigInt(m[1]!) * 100n + BigInt((m[2] ?? "0").padEnd(2, "0"));
}
