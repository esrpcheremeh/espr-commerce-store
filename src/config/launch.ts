/**
 * Pre-launch state (owner 2026-12-24). While true, every storefront page shows the preview notice,
 * search engines are asked not to list the site, and example reviews may be shown. Set to false at
 * launch, when real Stripe keys are added and the store moves to its own domain; the example reviews
 * are removed in the same change.
 */
export const PRE_LAUNCH = true;

export const PRE_LAUNCH_NOTICE = "Preview store: we're not open yet. Products, prices and reviews are examples, and orders aren't fulfilled.";
