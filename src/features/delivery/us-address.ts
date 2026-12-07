import { isUsStateCode, type UsStateCode } from "@/config/us-states";

/** A US postal address as customers write it: street, optional unit, city, state, ZIP. */
export type UsAddress = { line1: string; line2?: string; city: string; state: UsStateCode | ""; zip: string };

export type UsAddressErrors = Partial<Record<"line1" | "city" | "state" | "zip", string>>;

/** "12345" or "12345-6789" (spaces and a missing hyphen are tidied); null if not a ZIP code. */
export function normaliseZip(input: string): string | null {
  const d = input.replace(/[\s-]/g, "");
  if (/^\d{5}$/.test(d)) return d;
  if (/^\d{9}$/.test(d)) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return null;
}

export function validateUsAddress(a: UsAddress): UsAddressErrors {
  const e: UsAddressErrors = {};
  if (a.line1.trim().length < 3) e.line1 = "Enter the street address, e.g. 123 Main St";
  if (a.city.trim().length < 2) e.city = "Enter the city";
  if (!a.state || !isUsStateCode(a.state)) e.state = "Choose the state";
  if (!normaliseZip(a.zip)) e.zip = "Enter a 5-digit ZIP code, e.g. 10001";
  return e;
}

/** Two-line US format: "123 Main St, Apt 4B" / "Springfield, IL 62701". */
export function formatUsAddress(a: UsAddress): [string, string] {
  const street = [a.line1.trim(), a.line2?.trim()].filter(Boolean).join(", ");
  return [street, `${a.city.trim()}, ${a.state} ${normaliseZip(a.zip) ?? a.zip.trim()}`];
}
