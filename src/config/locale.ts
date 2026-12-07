import { MARKET } from "./market";

/**
 * Locale defaults, centralised (FOLDER_STRUCTURE.md §6) and taken from the active market
 * (src/config/market.ts). Nothing else hardcodes country logic. Ghana reference lists follow.
 */
export const LOCALE = MARKET.lang;
export const CURRENCY = MARKET.currency;
export const TIME_ZONE = MARKET.timeZone;
export const COUNTRY_CODE = MARKET.countryCode;
export const PHONE_PREFIX = MARKET.phone.prefix;

/** Ghana's 16 administrative regions. */
export const GHANA_REGIONS = [
  "Ahafo", "Ashanti", "Bono", "Bono East", "Central", "Eastern", "Greater Accra", "North East",
  "Northern", "Oti", "Savannah", "Upper East", "Upper West", "Volta", "Western", "Western North",
] as const;

/** Regional capitals and major towns, used for delivery information. */
export const GHANA_CITIES = [
  "Accra", "Tema", "Kumasi", "Takoradi", "Cape Coast", "Tamale", "Ho", "Koforidua",
  "Sunyani", "Techiman", "Bolgatanga", "Wa", "Dambai", "Damongo", "Nalerigu", "Goaso", "Sefwi Wiawso",
] as const;
