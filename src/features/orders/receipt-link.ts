/**
 * The readable part of a receipt link: `/receipt/ES2612149941/jane-doe`. The name is only there to
 * make the link recognisable; the signed key in `?k=` is what opens it (server/order-link.ts).
 */
export function nameSlug(name: string): string {
  const slug = name.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
  return slug || "customer";
}

export const receiptPath = (number: string, name: string) => `/receipt/${encodeURIComponent(number)}/${nameSlug(name)}`;
