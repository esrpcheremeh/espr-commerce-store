import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed links for one record: `<uuid>.<signature>`, an HMAC of the id with a server secret and a
 * purpose, so a link only ever opens the record it was issued for, for that purpose, and cannot be
 * forged or edited. Used by review-email unsubscribe links. `signedKey` is the short form for
 * readable links (receipt links: the order number in the path, the key in `?k=`).
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function sign(purpose: string, id: string, secret: string): string {
  return createHmac("sha256", `${purpose}:${secret}`).update(id).digest("base64url");
}

export function signedIdToken(purpose: string, id: string, secret: string): string {
  if (!UUID.test(id)) throw new Error("Invalid id");
  if (!secret) throw new Error("Missing secret");
  return `${id}.${sign(purpose, id, secret)}`;
}

/** The id the token was issued for (for this purpose), or null if it is malformed or not signed with `secret`. */
export function verifySignedIdToken(purpose: string, token: string | null | undefined, secret: string | undefined): string | null {
  if (!token || !secret) return null;
  const [id, signature, extra] = token.split(".");
  if (!id || !signature || extra !== undefined || !UUID.test(id)) return null;
  const expected = Buffer.from(sign(purpose, id, secret));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given) ? id : null;
}

/** Short key for a readable link: the first 22 characters (132 bits) of the HMAC of `value`. */
export function signedKey(purpose: string, value: string, secret: string): string {
  if (!value || !secret) throw new Error("Missing value or secret");
  return sign(purpose, value, secret).slice(0, 22);
}

/** Whether `key` was issued for `value` (for this purpose) with `secret`. */
export function verifySignedKey(purpose: string, value: string, key: string | null | undefined, secret: string | undefined): boolean {
  if (!key || !secret || !value) return false;
  const expected = Buffer.from(signedKey(purpose, value, secret));
  const given = Buffer.from(key);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
