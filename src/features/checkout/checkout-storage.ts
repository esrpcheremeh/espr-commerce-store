/** Browser storage for an unfinished US checkout (this tab only; never card details). */
export const CHECKOUT_SAVED_STORAGE = "espr.checkout.v1";
/** The checkout key for the order being placed, so a reload or retry never makes a second order. */
export const CHECKOUT_KEY_STORAGE = "espr.checkout.key.v1";

/** Forget the checkout once its order exists (checkout, or the order page after a payment redirect). */
export function clearCheckoutStorage(): void {
  try {
    sessionStorage.removeItem(CHECKOUT_SAVED_STORAGE);
    sessionStorage.removeItem(CHECKOUT_KEY_STORAGE);
  } catch { /* storage blocked: nothing kept */ }
}
