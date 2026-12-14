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
 * Why a typed US number is not a real, diallable North American number, or null when it is.
 * Checks the shape (10 digits, or 11 starting with 1) and the numbering plan: area code and
 * exchange cannot start with 0 or 1, cannot be an N11 service code (211, 411, 911…), area codes
 * with 9 as the middle digit and 37X/96X/555 are not in service, and 555-0100 to 555-0199 are
 * reserved for fiction. It cannot tell whether the line is connected: labels say "Valid US
 * number", never "verified" (HUG_CHOICE_DESIGN_CONSTITUTION.md section 14).
 */
export function usPhoneProblem(input: string): "length" | "area" | "exchange" | "reserved" | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  if (d.length !== 10) return "length";
  const area = d.slice(0, 3);
  const exchange = d.slice(3, 6);
  const n11 = (x: string) => x[1] === "1" && x[2] === "1";
  if (/^[01]/.test(area) || n11(area) || area[1] === "9" || /^(37|96)/.test(area) || area === "555") return "area";
  if (/^[01]/.test(exchange) || n11(exchange)) return "exchange";
  if (exchange === "555" && /^01\d\d$/.test(d.slice(6))) return "reserved";
  return null;
}

/** "(212) 555-1234", "212-555-1234", "+1 212 555 1234" → "+12125551234"; null if not a valid US number (usPhoneProblem). */
export function normaliseUsPhone(input: string): string | null {
  if (usPhoneProblem(input)) return null;
  const d = input.replace(/\D/g, "");
  return `+1${d.slice(-10)}`;
}

/** Formats as the customer types: "2125" → "(212) 5", "2125551234" → "(212) 555-1234". A leading 1 is dropped. */
export function formatUsPhoneInput(input: string): string {
  let d = input.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  else if (d.startsWith("1")) d = d.slice(1);
  d = d.slice(0, 10);
  if (d.length < 4) return d.length ? `(${d}` : "";
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

/** Customer-facing message for a US number, or null when it is valid. */
export function usPhoneError(input: string): string | null {
  const p = usPhoneProblem(input);
  if (!p) return null;
  if (p === "length") return "Enter a 10-digit US phone number";
  if (p === "reserved") return "555-01XX numbers are reserved and can't receive calls. Enter your own number";
  return `${p === "area" ? "That area code" : "That number"} isn't in service in the US. Check the number`;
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
