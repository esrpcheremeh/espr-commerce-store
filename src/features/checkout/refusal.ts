/**
 * Customer-facing message for a database refusal at checkout (one wording for the quote, the
 * simulated checkout and Stripe). `fallback` is used for anything unexpected.
 */
export function refusalMessage(message: string | undefined, fallback: string): string {
  const m = message ?? "";
  const sold = /Out of stock: (.+)$/.exec(m);
  if (sold) return `Sorry, ${sold[1]} has just sold out.`;
  if (m.includes("Item unavailable")) return "An item in your cart is no longer available.";
  if (m.includes("TVs do not ship to PO boxes")) return "TVs can't be delivered to a PO box. Enter a street address.";
  if (m.includes("TVs do not ship")) return "TVs ship to the 48 contiguous states and Washington, D.C. only. Remove the TV or choose another address.";
  if (m.includes("Invalid address")) return "Please check your delivery address and phone number.";
  return fallback;
}

/** Which checkout step fixes a refusal: the address, the cart, or neither. */
export function refusalFix(message: string): "delivery" | "cart" | null {
  if (/sold out|no longer available/.test(message)) return "cart";
  if (/address|PO box|48 contiguous/.test(message)) return "delivery";
  return null;
}
