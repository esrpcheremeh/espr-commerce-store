import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed unsubscribe link for review request emails: `<user id>.<signature>`. The signature is an
 * HMAC of the user id with a server secret, so a link only ever unsubscribes the customer it was
 * sent to and cannot be forged or edited. No sign-in is needed (one page, as US law requires).
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function sign(userId: string, secret: string): string {
  return createHmac("sha256", `review-unsubscribe:${secret}`).update(userId).digest("base64url");
}

export function unsubscribeToken(userId: string, secret: string): string {
  if (!UUID.test(userId)) throw new Error("Invalid user id");
  if (!secret) throw new Error("Missing secret");
  return `${userId}.${sign(userId, secret)}`;
}

/** The user id the token was issued for, or null if it is malformed or not signed with `secret`. */
export function verifyUnsubscribeToken(token: string | null | undefined, secret: string | undefined): string | null {
  if (!token || !secret) return null;
  const [userId, signature, extra] = token.split(".");
  if (!userId || !signature || extra !== undefined || !UUID.test(userId)) return null;
  const expected = Buffer.from(sign(userId, secret));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given) ? userId : null;
}
