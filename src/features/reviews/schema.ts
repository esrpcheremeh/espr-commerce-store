import { z } from "zod";

/** A customer's review as submitted. The database enforces the same limits again. */
export const ReviewInput = z.object({
  productId: z.string().uuid(),
  slug: z.string().regex(/^[a-z0-9-]{1,120}$/),
  rating: z.coerce.number().int().min(1, "Choose a star rating.").max(5, "Choose a star rating."),
  title: z.string().trim().min(2, "Add a short title.").max(120, "Keep the title under 120 characters."),
  body: z.string().trim().min(10, "Tell other shoppers a little more (at least 10 characters).").max(2000, "Keep your review under 2,000 characters."),
  authorName: z.string().trim().min(1, "Add the name to show with your review.").max(40, "Keep the name under 40 characters."),
});
export type ReviewInput = z.infer<typeof ReviewInput>;

export type Review = {
  id: string;
  rating: number;
  title: string;
  body: string;
  authorName: string;
  verifiedPurchase: boolean;
  /** Pre-launch example review (no reviewer account); labelled on the page. */
  isExample: boolean;
  createdAt: string;
};
