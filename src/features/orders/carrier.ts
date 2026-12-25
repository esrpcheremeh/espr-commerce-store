/**
 * The shipping company of a tracking number, read from the number's own format (owner 2026-12-25:
 * show DHL, FedEx, UPS or USPS for the carrier actually assigned). Only formats that belong to one
 * carrier are matched; anything else returns null and no carrier name is shown. Links go to each
 * carrier's public tracking page, which is where carrier scans and delivery changes live.
 */
/** Shipping companies an admin can choose, in the order shown. */
export const CARRIERS = [
  { id: "ups", name: "UPS" },
  { id: "usps", name: "USPS" },
  { id: "fedex", name: "FedEx" },
  { id: "dhl", name: "DHL" },
] as const;

/**
 * Logos in public/carriers/ (owner 2026-12-25: the real brand marks). UPS (2014 shield), FedEx
 * (2016 corporate logo, framed to the FedEx wordmark) and DHL are the full-colour logo files from
 * Wikimedia Commons; USPS is the eagle mark in USPS blue (Simple Icons) until the official file is
 * added. Shown only beside the name of the carrier shipping the order, to identify it.
 */
export type Carrier = { id: "ups" | "usps" | "fedex" | "dhl"; name: string; trackUrl: string; logo: string };

const RULES: { id: Carrier["id"]; name: string; test: RegExp; url: (n: string) => string }[] = [
  { id: "ups", name: "UPS", test: /^1Z[0-9A-Z]{16}$/, url: (n) => `https://www.ups.com/track?tracknum=${n}` },
  { id: "usps", name: "USPS", test: /^(9[2-5]\d{18,20}|[A-Z]{2}\d{9}US)$/, url: (n) => `https://tools.usps.com/go/TrackConfirmAction?tLabels=${n}` },
  { id: "fedex", name: "FedEx", test: /^(\d{12}|\d{15})$/, url: (n) => `https://www.fedex.com/fedextrack/?trknbr=${n}` },
  { id: "dhl", name: "DHL", test: /^\d{10}$/, url: (n) => `https://www.dhl.com/us-en/home/tracking/tracking-express.html?submit=1&tracking-id=${n}` },
];

/**
 * The order's carrier: the one an admin chose when it shipped (orders.carrier), else the one the
 * tracking number's format identifies (orders shipped before the picker existed).
 */
export function carrierFor(trackingNumber: string | null | undefined, chosen?: string | null): Carrier | null {
  const n = (trackingNumber ?? "").toUpperCase().replace(/[\s-]/g, "");
  const r = (chosen ? RULES.find((x) => x.id === chosen) : undefined) ?? RULES.find((x) => x.test.test(n));
  return r ? { id: r.id, name: r.name, trackUrl: r.url(encodeURIComponent(n)), logo: `/carriers/${r.id}.svg` } : null;
}
