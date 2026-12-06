import "server-only";

/**
 * Preview fixtures: clearly labelled sample data shown only when ESPR_PREVIEW_FIXTURES=1 (set on
 * Vercel *preview* deployments only, never production) AND the live database has no matching
 * records. Fixtures never mix with live records and are never written anywhere.
 */
/**
 * Starter catalogue (owner decision 2026-12-06): the 20 starter products in `catalog/fixtures.ts`
 * show on every deployment, production included, while the live catalogue is empty. They disappear
 * automatically once real products are published. ESPR_PREVIEW_FIXTURES=0 turns them off (tests).
 * Checkout stays locked until payments are switched on, so nothing can be ordered.
 */
export function starterCatalogEnabled(): boolean {
  return process.env.ESPR_PREVIEW_FIXTURES !== "0";
}

export function previewFixturesEnabled(): boolean {
  return process.env.ESPR_PREVIEW_FIXTURES === "1" && process.env.VERCEL_ENV !== "production";
}
