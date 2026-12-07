"use client";
/**
 * Advertising tags for retargeting (owner decision 2026-12-07): Meta (Facebook/Instagram) Pixel
 * and Google tag. They load only when an ID is configured AND the visitor has said yes in the
 * cookie banner (Ghana Data Protection Act, 2012). IDs are public, set in Vercel as
 * NEXT_PUBLIC_META_PIXEL_ID and NEXT_PUBLIC_GOOGLE_TAG_ID. No personal details are sent.
 */
const META = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";
const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID ?? "";

export const META_PIXEL_ID = /^\d{6,20}$/.test(META) ? META : null;
export const GOOGLE_TAG_ID = /^(AW|G)-[A-Z0-9]{4,20}$/.test(GOOGLE) ? GOOGLE : null;
export const ADS_CONFIGURED = Boolean(META_PIXEL_ID || GOOGLE_TAG_ID);

type Item = { id: string; name: string; pricePesewas: string | number; quantity?: number };
type AdEvent =
  | { name: "view_item"; item: Item }
  | { name: "add_to_cart"; item: Item }
  | { name: "begin_checkout"; valuePesewas: string | number; items: Item[] }
  | { name: "purchase"; orderId: string; valuePesewas: string | number; items: Item[] };

type W = Window & { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void };
const cedis = (p: string | number) => Number(p) / 100;

/** Send a shopping event to the ad networks the visitor agreed to (no-op otherwise). */
export function trackAd(e: AdEvent) {
  if (typeof window === "undefined") return;
  const w = window as W;
  const items = "item" in e ? [e.item] : e.items;
  const value = "item" in e ? cedis(e.item.pricePesewas) * (e.item.quantity ?? 1) : cedis(e.valuePesewas);
  const contents = items.map((i) => ({ id: i.id, quantity: i.quantity ?? 1, item_price: cedis(i.pricePesewas) }));
  const meta = { view_item: "ViewContent", add_to_cart: "AddToCart", begin_checkout: "InitiateCheckout", purchase: "Purchase" }[e.name];
  w.fbq?.("track", meta, { currency: "GHS", value, content_type: "product", content_ids: items.map((i) => i.id), contents });
  w.gtag?.("event", e.name, {
    currency: "GHS", value, ...(e.name === "purchase" ? { transaction_id: e.orderId } : {}),
    items: items.map((i) => ({ item_id: i.id, item_name: i.name, price: cedis(i.pricePesewas), quantity: i.quantity ?? 1 })),
  });
}
