/**
 * Demo card payment (test mode, no payment provider connected). The form is filled with Stripe's
 * public test card and only test cards are accepted: a real card number is refused and never kept
 * or sent anywhere. Nothing leaves the browser except "card" as the payment method.
 */
export const DEMO_CARD = { number: "4242 4242 4242 4242", cvc: "123" } as const;

/** Stripe's documented test cards that the demo accepts, and what each does. */
const TEST_CARDS: Record<string, { brand: string; outcome: "approved" | "declined" }> = {
  "4242424242424242": { brand: "Visa", outcome: "approved" },
  "4000056655665556": { brand: "Visa (debit)", outcome: "approved" },
  "5555555555554444": { brand: "Mastercard", outcome: "approved" },
  "378282246310005": { brand: "American Express", outcome: "approved" },
  "6011111111111117": { brand: "Discover", outcome: "approved" },
  "4000000000000002": { brand: "Visa", outcome: "declined" },
};

export type DemoCard = { number: string; expiry: string; cvc: string };
export type DemoCardErrors = Partial<Record<"cardNumber" | "cardExpiry" | "cardCvc", string>>;

/** Default expiry: December, two years ahead ("12 / 28"). */
export function defaultExpiry(now = new Date()): string {
  return `12 / ${String((now.getFullYear() + 2) % 100).padStart(2, "0")}`;
}

/** "4242424242424242" → "4242 4242 4242 4242" (Amex 4-6-5). */
export function formatCardNumber(input: string): string {
  const d = input.replace(/\D/g, "").slice(0, 19);
  if (/^3[47]/.test(d)) return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(" ");
  return d.replace(/(.{4})/g, "$1 ").trim();
}

export function formatExpiry(input: string): string {
  const d = input.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
}

export function testCard(number: string) {
  return TEST_CARDS[number.replace(/\D/g, "")] ?? null;
}

export function validateDemoCard(c: DemoCard, now = new Date()): DemoCardErrors {
  const e: DemoCardErrors = {};
  if (!testCard(c.number)) e.cardNumber = "Demo checkout: only test cards work, e.g. 4242 4242 4242 4242. Never enter a real card here.";
  const m = /^(\d{2}) \/ (\d{2})$/.exec(c.expiry.trim());
  const month = m ? Number(m[1]) : 0;
  const year = m ? 2000 + Number(m[2]) : 0;
  if (!m || month < 1 || month > 12 || year * 12 + month < now.getFullYear() * 12 + now.getMonth() + 1) e.cardExpiry = "Enter a future date, e.g. 12 / 28";
  const amex = /^3[47]/.test(c.number.replace(/\D/g, ""));
  if (!(amex ? /^\d{4}$/ : /^\d{3}$/).test(c.cvc.trim())) e.cardCvc = amex ? "Enter the 4-digit code" : "Enter the 3-digit code";
  return e;
}
