import "server-only";

/**
 * Stripe configuration status (ADR 0004). Keys live only in Vercel environment variables; this
 * module reports whether each is present and which mode it is in, and never returns a key value.
 * Payment code (later, owner-approved) reads the keys here on the server only.
 */
export type StripeMode = "test" | "live" | "invalid" | "missing";
export type StripeStatus = { secretKey: StripeMode; publishableKey: StripeMode; webhookSecret: "set" | "missing"; ready: boolean };

function modeOf(value: string | undefined, prefixes: { test: string[]; live: string[] }): StripeMode {
  if (!value || value.includes("replace_me")) return "missing";
  if (prefixes.test.some((p) => value.startsWith(p))) return "test";
  if (prefixes.live.some((p) => value.startsWith(p))) return "live";
  return "invalid";
}

export function stripeStatus(env: Record<string, string | undefined> = process.env): StripeStatus {
  const secretKey = modeOf(env.STRIPE_SECRET_KEY, { test: ["sk_test_", "rk_test_"], live: ["sk_live_", "rk_live_"] });
  const publishableKey = modeOf(env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, { test: ["pk_test_"], live: ["pk_live_"] });
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_") && !env.STRIPE_WEBHOOK_SECRET.includes("replace_me") ? "set" : "missing";
  const ready = (secretKey === "test" || secretKey === "live") && publishableKey === secretKey && webhookSecret === "set";
  return { secretKey, publishableKey, webhookSecret, ready };
}
