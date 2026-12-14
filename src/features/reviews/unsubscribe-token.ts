import { signedIdToken, verifySignedIdToken } from "@/lib/signed-id";

/**
 * Signed unsubscribe link for review request emails: `<user id>.<signature>` (src/lib/signed-id.ts).
 * A link only ever unsubscribes the customer it was sent to and cannot be forged or edited. No
 * sign-in is needed (one page, as US law requires).
 */
export function unsubscribeToken(userId: string, secret: string): string {
  return signedIdToken("review-unsubscribe", userId, secret);
}

/** The user id the token was issued for, or null if it is malformed or not signed with `secret`. */
export function verifyUnsubscribeToken(token: string | null | undefined, secret: string | undefined): string | null {
  return verifySignedIdToken("review-unsubscribe", token, secret);
}
