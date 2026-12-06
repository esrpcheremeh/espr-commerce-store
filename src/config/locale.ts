/** Ghana defaults, centralised (FOLDER_STRUCTURE.md §6). Nothing else hardcodes country logic. */
export const LOCALE = "en-GH";
export const CURRENCY = "GHS";
export const TIME_ZONE = "Africa/Accra";
export const COUNTRY_CODE = "GH";
export const PHONE_PREFIX = "+233";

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
