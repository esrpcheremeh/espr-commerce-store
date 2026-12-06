import "server-only";

/**
 * Preview fixtures: clearly labelled sample data shown only when ESPR_PREVIEW_FIXTURES=1 (set on
 * Vercel *preview* deployments only, never production) AND the live database has no matching
 * records. Fixtures never mix with live records and are never written anywhere.
 */
export function previewFixturesEnabled(): boolean {
  return process.env.ESPR_PREVIEW_FIXTURES === "1" && process.env.VERCEL_ENV !== "production";
}
