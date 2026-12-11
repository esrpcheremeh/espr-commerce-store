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
  /** Effective date shown at the top of every policy page. */
  policiesUpdated: MARKET.store.policiesUpdated,
  /** Business details shown on the contact, about and policy pages (owner-supplied, 2026-12-07). */
  legalName: BRAND.legalName,
  /** Address, map pin and opening hours follow the market (src/config/market.ts). */
  address: MARKET.store.address,
  /** Where the business is based, for pages that show no street address. */
  area: MARKET.store.area,
  location: MARKET.store.location,
  phone: { display: "+1 717 800 7732", tel: "+17178007732" },
  whatsapp: { display: "+1 (717) 885-4416", number: "17178854416" },
  email: "esrpcheremeh@gmail.com",
  hours: MARKET.store.hours,
} as const;

/** WhatsApp chat link with a friendly opening message the customer can edit. */
export function whatsappUrl(text = `Hello ${BRAND.shortName}, I would like some help, please.`) {
  return `https://wa.me/${SITE.whatsapp.number}?text=${encodeURIComponent(text)}`;
}
