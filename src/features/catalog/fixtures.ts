import type { CatalogCategory, CatalogProduct } from "./types";

/**
 * PREVIEW FIXTURES — sample catalogue for preview deployments only.
 * These are not ESPR products, are not for sale and are never written to any database.
 * Shown only when ESPR_PREVIEW_FIXTURES=1 and the live catalogue is empty, always with a visible
 * "Sample catalogue" notice. Brand names are deliberately generic.
 */
export const FIXTURE_CATEGORIES: CatalogCategory[] = [
  { id: "fx-cat-electronics", name: "Electronics", slug: "electronics", description: "Phones accessories, power and audio.", parentId: null },
  { id: "fx-cat-home", name: "Home & Kitchen", slug: "home-kitchen", description: "Cookware, appliances and home essentials.", parentId: null },
  { id: "fx-cat-fashion", name: "Fashion", slug: "fashion", description: "Clothing, bags and accessories.", parentId: null },
  { id: "fx-cat-beauty", name: "Health & Beauty", slug: "health-beauty", description: "Personal care and wellness.", parentId: null },
];

type Seed = [slug: string, name: string, category: string, description: string, variants: [name: string, pesewas: number, inStock: boolean][]];

const SEEDS: Seed[] = [
  ["rechargeable-led-lantern", "Rechargeable LED Lantern", "electronics", "Bright, long-lasting lantern for power outages, with USB charging and three brightness levels.", [["Standard", 18500, true]]],
  ["usb-c-fast-charger-25w", "USB-C Fast Charger 25W", "electronics", "Compact wall charger with a Ghana-standard 3-pin plug and overheat protection.", [["Charger only", 9500, true], ["With 1m cable", 12000, true]]],
  ["wireless-earbuds", "Wireless Earbuds", "electronics", "Bluetooth earbuds with charging case and up to 20 hours of total playback.", [["Black", 32000, true], ["White", 32000, false]]],
  ["power-bank-20000mah", "Power Bank 20,000 mAh", "electronics", "High-capacity power bank with two USB outputs and an LED charge indicator.", [["Standard", 26500, false]]],
  ["non-stick-frying-pan-28cm", "Non-stick Frying Pan 28 cm", "home-kitchen", "Durable non-stick pan suitable for gas and electric stoves.", [["28 cm", 21000, true]]],
  ["rice-cooker-1-8l", "Rice Cooker 1.8 L", "home-kitchen", "Automatic rice cooker with keep-warm function and steaming tray.", [["1.8 L", 45000, true]]],
  ["insulated-water-flask-1l", "Insulated Water Flask 1 L", "home-kitchen", "Stainless steel flask that keeps drinks cold for 24 hours or hot for 12.", [["Navy", 15500, true], ["Orange", 15500, true]]],
  ["countertop-blender-1-5l", "Countertop Blender 1.5 L", "home-kitchen", "Two-speed blender with pulse function, ideal for smoothies and pepper.", [["1.5 L", 52000, true]]],
  ["cotton-polo-shirt", "Cotton Polo Shirt", "fashion", "Breathable cotton polo for everyday wear.", [["M", 12000, true], ["L", 12000, true], ["XL", 12000, false]]],
  ["african-print-tote-bag", "African Print Tote Bag", "fashion", "Roomy tote bag in a wax-print pattern with an inner zip pocket.", [["Standard", 9000, true]]],
  ["school-backpack", "School Backpack", "fashion", "Water-resistant backpack with padded laptop sleeve.", [["Standard", 17500, true]]],
  ["shea-butter-body-lotion-400ml", "Shea Butter Body Lotion 400 ml", "health-beauty", "Moisturising lotion made with shea butter.", [["400 ml", 6500, true]]],
  ["digital-thermometer", "Digital Thermometer", "health-beauty", "Fast-reading digital thermometer with fever alert.", [["Standard", 5500, true]]],
];

export const FIXTURE_PRODUCTS: CatalogProduct[] = SEEDS.map(([slug, name, categorySlug, description, variants], i) => {
  const category = FIXTURE_CATEGORIES.find((c) => c.slug === categorySlug)!;
  return {
    id: `fx-prod-${i + 1}`,
    slug,
    name,
    description,
    brand: "Sample brand",
    categoryName: category.name,
    categorySlug,
    imageUrl: null,
    variants: variants.map(([vName, pesewas, inStock], j) => ({
      id: `fx-var-${i + 1}-${j + 1}`,
      name: vName,
      sku: `SAMPLE-${String(i + 1).padStart(3, "0")}-${j + 1}`,
      pricePesewas: String(pesewas),
      compareAtPesewas: null,
      inStock,
      attributes: {},
    })),
  };
});
