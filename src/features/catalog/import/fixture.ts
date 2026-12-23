import { extractProduct } from "./extract";

/**
 * Preview only (no network, no admin): one fixed example page at https://import.example shows how
 * importing works. Its pictures are the store's own preview photos.
 */
const PAGE = `<html><head><meta property="og:site_name" content="Example Maker">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"ProductGroup","name":"Insulated Travel Mug 16 oz",
"brand":{"@type":"Brand","name":"Example Maker"},"description":"<p>Keeps drinks hot for 6 hours.</p><ul><li>Leak-proof lid</li><li>Dishwasher safe</li></ul>",
"category":"Home & Living > Kitchen","model":"TM-16","additionalProperty":[{"@type":"PropertyValue","name":"Capacity","value":"16 oz"}],
"variesBy":["https://schema.org/color"],"hasVariant":[
{"@type":"Product","sku":"TM-16-BLK","color":"Black","offers":{"@type":"Offer","price":"24.99","priceCurrency":"USD"}},
{"@type":"Product","sku":"TM-16-RED","color":"Red","offers":{"@type":"Offer","price":"24.99","priceCurrency":"USD"}}]}</script></head></html>`;

const PHOTOS = ["/preview/products/coffee.jpg", "/preview/products/casserole-pot.jpg"];

export function FIXTURE_IMPORT(url: string) {
  if (/\.(jpe?g|png|webp)$/i.test(new URL(url).pathname)) {
    return { ok: true as const, kind: "image" as const, sourceUrl: url, host: "import.example", images: [PHOTOS[0]!], message: "Image found on import.example." };
  }
  const product = { ...extractProduct(PAGE, url), images: PHOTOS };
  return { ok: true as const, kind: "page" as const, sourceUrl: url, host: "import.example", siteName: product.siteName, product, images: PHOTOS, message: `Product details imported from ${product.siteName}.` };
}

export const FIXTURE_LIBRARY = [
  { id: "fx-lib-1", src: "/preview/products/bedsheet-set.jpg", product: "Cotton Bedsheet Set" },
  { id: "fx-lib-2", src: "/preview/products/body-cream.jpg", product: "Shea Body Cream" },
  { id: "fx-lib-3", src: "/preview/products/canvas-backpack.jpg", product: "Canvas Backpack" },
  { id: "fx-lib-4", src: "/preview/products/canvas-sneakers.jpg", product: "Canvas Sneakers" },
];
