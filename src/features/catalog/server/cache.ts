import "server-only";
import { revalidateTag } from "next/cache";

/**
 * Stock or prices changed outside a Server Action (an order took or returned stock): expire the
 * cached catalogue now so the next visitor sees current availability (Instant Updates doctrine).
 */
export function catalogChanged() {
  revalidateTag("catalog", { expire: 0 });
}
