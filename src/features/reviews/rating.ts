/** Rating display helpers shared by product cards, the product page and admin. Pure: no data access. */

export type RatingSummary = { average: number; count: number };

export type StarFill = "full" | "half" | "empty";

/** Five stars for an average rating, rounded to the nearest half star (4.3 → 4½, 4.8 → 5). */
export function starFills(average: number): StarFill[] {
  const halves = Math.round(Math.min(Math.max(average, 0), 5) * 2);
  return Array.from({ length: 5 }, (_, i) => (halves >= (i + 1) * 2 ? "full" : halves === i * 2 + 1 ? "half" : "empty"));
}

/** "4.8" — one decimal, always. */
export const formatAverage = (average: number) => average.toFixed(1);

/** "1 review", "286 reviews". */
export const reviewCountLabel = (count: number) => `${count.toLocaleString("en-US")} review${count === 1 ? "" : "s"}`;

/** Screen-reader sentence for a rating. */
export const ratingSentence = ({ average, count }: RatingSummary) =>
  `Rated ${formatAverage(average)} out of 5 from ${reviewCountLabel(count)}`;

/** Count of reviews per star, 5 down to 1, for the bars on the product page. */
export function ratingDistribution(ratings: number[]): { stars: number; count: number }[] {
  return [5, 4, 3, 2, 1].map((stars) => ({ stars, count: ratings.filter((r) => r === stars).length }));
}

/** Default public name from an account name: "Ama Mensah" → "Ama M.". Never the email address. */
export function defaultAuthorName(fullName: string | null | undefined): string {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.slice(0, 30) ?? "";
  const last = parts.length > 1 ? parts.at(-1)?.charAt(0).toUpperCase() : "";
  return last ? `${first} ${last}.` : first;
}
