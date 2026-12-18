/** Staff-facing payment line, e.g. "Card payment" or "Card refund". Store-side details stay internal. */
const METHOD: Record<string, string> = { card: "Card", momo: "Mobile money", cod: "Pay on delivery" };

export function paymentLabel(p: { method: string; type: string }): string {
  return `${METHOD[p.method] ?? "Payment"} ${p.type === "refund" ? "refund" : "payment"}`;
}
