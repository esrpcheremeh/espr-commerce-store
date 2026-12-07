import { BRAND } from "./brand";
import { MARKET } from "./market";

/** Store details: identity from the active brand (src/config/brand.ts), contact details below. */
export const SITE = {
  name: BRAND.name,
  shortName: BRAND.shortName,
  tagline: BRAND.tagline,
  /** Public address of the live store, used in WhatsApp messages. */
  url: "https://esprstore.vercel.app",
  description: `Shop quality everyday products online and get them delivered anywhere in ${MARKET.country}.`,
  /** Date shown as "Last updated" on the policy pages. */
  policiesUpdated: "6 December 2026",
  /** Business details shown on the contact, about and policy pages (owner-supplied, 2026-12-07). */
  legalName: BRAND.legalName,
  address: "Kwame Nkrumah Avenue, Accra Central (CBD), Accra, Ghana",
  /** Map pin for the address (approximate, street level). */
  location: { lat: 5.5525, lon: -0.2075 },
  phone: { display: "+1 717 800 7732", tel: "+17178007732" },
  whatsapp: { display: "+1 (717) 885-4416", number: "17178854416" },
  email: "esrpcheremeh@gmail.com",
  hours: "Monday to Saturday, 8am to 6pm",
} as const;

/** WhatsApp chat link with a friendly opening message the customer can edit. */
export function whatsappUrl(text = `Hello ${BRAND.shortName}, I would like some help, please.`) {
  return `https://wa.me/${SITE.whatsapp.number}?text=${encodeURIComponent(text)}`;
}
