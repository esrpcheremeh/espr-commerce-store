import type { CatalogCategory, CatalogProduct } from "./types";

/**
 * PREVIEW FIXTURES — sample catalogue for preview deployments only.
 * These are not ESPR products, are not for sale and are never written to any database.
 * Shown only when ESPR_PREVIEW_FIXTURES=1 and the live catalogue is empty, always with a visible
 * "Sample catalogue" notice. Brand names are deliberately generic. Images under /preview/ are
 * cut from the owner's design mockups (docs/design/brand-assets.md) and are samples only.
 * Order matters: variant ids (fx-var-<product>-<variant>) are positional and used by tests.
 */
export const FIXTURE_CATEGORIES: CatalogCategory[] = [
  { id: "fx-cat-electronics", name: "Electronics", slug: "electronics", description: "Audio, computers, wearables and power.", parentId: null },
  { id: "fx-cat-home", name: "Home & Living", slug: "home-living", description: "Kitchen appliances, cookware and home essentials.", parentId: null },
  { id: "fx-cat-fashion", name: "Fashion & Apparel", slug: "fashion", description: "Clothing, bags and accessories.", parentId: null },
  { id: "fx-cat-beauty", name: "Beauty & Personal Care", slug: "beauty-personal-care", description: "Skin care, personal care and wellness.", parentId: null },
  { id: "fx-cat-groceries", name: "Groceries", slug: "groceries", description: "Pantry staples and everyday food.", parentId: null },
  { id: "fx-cat-phones", name: "Phones & Accessories", slug: "phones-accessories", description: "Smartphones, chargers and cases.", parentId: null },
  { id: "fx-cat-office", name: "Office & School", slug: "office-school", description: "Stationery, school bags and office supplies.", parentId: null },
];

type Variant = [name: string, pesewas: number, inStock: boolean, compareAt?: number];
type Seed = [slug: string, name: string, category: string, description: string, variants: Variant[], image?: string, isNew?: boolean];

const SEEDS: Seed[] = [
  ["rechargeable-led-lantern", "Rechargeable LED Lantern", "electronics", "Bright, long-lasting lantern for power outages, with USB charging and three brightness levels.", [["Standard", 18500, true]]],
  ["usb-c-fast-charger-25w", "USB-C Fast Charger 25W", "electronics", "Compact wall charger with a Ghana-standard 3-pin plug and overheat protection.", [["Charger only", 9500, true], ["With 1m cable", 12000, true]]],
  ["wireless-earbuds", "Wireless Earbuds", "electronics", "Bluetooth earbuds with charging case and up to 20 hours of total playback.", [["Black", 32000, true], ["White", 32000, false]]],
  ["power-bank-20000mah", "Power Bank 20,000 mAh", "phones-accessories", "High-capacity power bank with two USB outputs and an LED charge indicator.", [["Standard", 26500, false]]],
  ["non-stick-frying-pan-28cm", "Non-stick Frying Pan 28 cm", "home-living", "Durable non-stick pan suitable for gas and electric stoves.", [["28 cm", 21000, true]]],
  ["rice-cooker-1-8l", "Rice Cooker 1.8 L", "home-living", "Automatic rice cooker with keep-warm function and steaming tray.", [["1.8 L", 45000, true]]],
  ["insulated-water-flask-1l", "Insulated Water Flask 1 L", "home-living", "Stainless steel flask that keeps drinks cold for 24 hours or hot for 12.", [["Navy", 15500, true], ["Orange", 15500, true]]],
  ["countertop-blender-1-5l", "Countertop Blender 1.5 L", "home-living", "Two-speed blender with pulse function, ideal for smoothies and pepper.", [["1.5 L", 52000, true]]],
  ["cotton-polo-shirt", "Cotton Polo Shirt", "fashion", "Breathable cotton polo for everyday wear.", [["M", 12000, true], ["L", 12000, true], ["XL", 12000, false]]],
  ["african-print-tote-bag", "African Print Tote Bag", "fashion", "Roomy tote bag in a wax-print pattern with an inner zip pocket.", [["Standard", 9000, true]]],
  ["school-backpack", "School Backpack", "office-school", "Water-resistant backpack with padded laptop sleeve.", [["Standard", 17500, true]]],
  ["shea-butter-body-lotion-400ml", "Shea Butter Body Lotion 400 ml", "beauty-personal-care", "Moisturising lotion made with shea butter.", [["400 ml", 6500, true]]],
  ["digital-thermometer", "Digital Thermometer", "beauty-personal-care", "Fast-reading digital thermometer with fever alert.", [["Standard", 5500, true]]],
  // Products shown in the owner's design mockups.
  ["wireless-headphones-bluetooth", "Wireless Headphones (Bluetooth)", "electronics", "Over-ear Bluetooth headphones with soft cushions and long battery life.", [["Black", 45000, true, 50000]], "wireless-headphones"],
  ["multi-function-blender-1-5l", "Multi-Function Blender (1.5L)", "home-living", "Blender with a 1.5 L jar for smoothies, soups and pepper.", [["1.5 L", 32000, true]], "multi-function-blender"],
  ["smart-watch-fitness-calls", "Smart Watch (Fitness & Calls)", "electronics", "Smart watch with fitness tracking, notifications and Bluetooth calls.", [["Black", 65000, true]], "smart-watch", true],
  ["laptop-14-8gb-256gb", "Laptop – 14\" (8GB RAM, 256GB SSD)", "electronics", "Slim 14-inch laptop for work and school.", [["8GB / 256GB", 420000, true]], "laptop-14"],
  ["smartphone-128gb-4g", "Smartphone – 128GB (4G)", "phones-accessories", "4G smartphone with 128 GB storage and a large display.", [["128GB", 165000, true, 179900]], "smartphone-128gb"],
  ["air-fryer-5-5l", "Air Fryer – 5.5L", "home-living", "5.5 L digital air fryer for crispy food with little oil.", [["5.5 L", 78000, true]], "air-fryer"],
  ["long-grain-rice-5kg", "Long Grain Rice 5 kg", "groceries", "Long grain white rice in a resealable 5 kg bag.", [["5 kg", 11000, true]]],
  ["exercise-books-pack-10", "Exercise Books (Pack of 10)", "office-school", "Ruled exercise books, 80 pages each.", [["Pack of 10", 4500, true]]],
];

/** Shown first on the home page, matching the design mockups. */
export const FIXTURE_FEATURED_SLUGS = [
  "wireless-headphones-bluetooth", "multi-function-blender-1-5l", "smart-watch-fitness-calls",
  "laptop-14-8gb-256gb", "smartphone-128gb-4g", "air-fryer-5-5l",
];

export const FIXTURE_PRODUCTS: CatalogProduct[] = SEEDS.map(([slug, name, categorySlug, description, variants, image, isNew], i) => {
  const category = FIXTURE_CATEGORIES.find((c) => c.slug === categorySlug)!;
  return {
    id: `fx-prod-${i + 1}`,
    slug,
    name,
    description,
    brand: "Sample brand",
    categoryName: category.name,
    categorySlug,
    imageUrl: image ? `/preview/products/${image}.webp` : null,
    isNew: isNew ?? false,
    variants: variants.map(([vName, pesewas, inStock, compareAt], j) => ({
      id: `fx-var-${i + 1}-${j + 1}`,
      name: vName,
      sku: `SAMPLE-${String(i + 1).padStart(3, "0")}-${j + 1}`,
      pricePesewas: String(pesewas),
      compareAtPesewas: compareAt === undefined ? null : String(compareAt),
      inStock,
      attributes: {},
    })),
  };
});
