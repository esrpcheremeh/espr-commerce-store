import { MARKET, type MarketId } from "@/config/market";

/**
 * Phone numbers are stored in E.164 (+233…, +1…). Input and display follow the market; display of
 * a stored number follows the number's own country, so staff see either kind correctly.
 */

/** "024 123 4567", "0241234567", "+233 24 123 4567" → "+233241234567"; null if not a Ghana mobile number. */
export function normaliseGhanaPhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.startsWith("233")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return /^[2-5]\d{8}$/.test(d) ? `+233${d}` : null;
}

export function formatGhanaPhone(e164: string): string {
  const d = e164.replace(/^\+233/, "0");
  return `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

/**
 * "(212) 555-0123", "212-555-0123", "+1 212 555 0123" → "+12125550123"; null if not a valid
 * North American Numbering Plan number (area code and exchange cannot start with 0 or 1).
 */
export function normaliseUsPhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? `+1${d}` : null;
}

export function formatUsPhone(e164: string): string {
  const d = e164.replace(/^\+1/, "");
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

/** Normalise a number typed by a customer in the given market (the active one by default). */
export function normalisePhone(input: string, market: MarketId = MARKET.id): string | null {
  return market === "us" ? normaliseUsPhone(input) : normaliseGhanaPhone(input);
}

/** Display a stored E.164 number in its own country's format. */
export function formatPhone(e164: string): string {
  if (/^\+233\d{9}$/.test(e164)) return formatGhanaPhone(e164);
  if (/^\+1\d{10}$/.test(e164)) return formatUsPhone(e164);
  return e164;
}
