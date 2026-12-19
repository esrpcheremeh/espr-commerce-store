import { signedIdToken, verifySignedIdToken } from "@/lib/signed-id";

/** Signed unsubscribe link for marketing emails: one contact, cannot be forged or edited, no sign-in needed. */
export const offersUnsubscribeToken = (contactId: string, secret: string) => signedIdToken("offers-unsubscribe", contactId, secret);
export const verifyOffersUnsubscribeToken = (token: string | null | undefined, secret: string | undefined) => verifySignedIdToken("offers-unsubscribe", token, secret);
