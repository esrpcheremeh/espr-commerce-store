import type { CatalogCategory, CatalogProduct } from "./types";

/**
 * STARTER CATALOGUE — shown on every deployment while the live catalogue is empty (owner decision
 * 2026-12-06, see server/config/flags.ts). Never written to any database; checkout stays locked.
 * Photos are genuine photographs from Unsplash (Unsplash License); credits in docs/design/brand-assets.md.
 * Order matters: variant ids (fx-var-<product>-<variant>) are positional and used by tests.
 */
const img = (key: string) => `/preview/products/${key}.jpg`;

export const FIXTURE_CATEGORIES: CatalogCategory[] = [
  { id: "fx-cat-electronics", name: "Electronics", slug: "electronics", description: "Phones, computers, audio and wearables.", parentId: null, imageUrl: img("laptop") },
  { id: "fx-cat-home", name: "Home & Living", slug: "home-living", description: "Furniture, lighting, kitchen and bedding.", parentId: null, imageUrl: img("fabric-sofa") },
  { id: "fx-cat-fashion", name: "Fashion", slug: "fashion", description: "Clothing, shoes and bags.", parentId: null, imageUrl: img("chambray-shirt") },
  { id: "fx-cat-beauty", name: "Beauty", slug: "beauty", description: "Make-up, fragrance and skin care.", parentId: null, imageUrl: img("lipstick") },
  { id: "fx-cat-groceries", name: "Groceries", slug: "groceries", description: "Pantry staples and fresh food.", parentId: null, imageUrl: img("tomatoes") },
];

type Variant = [name: string, pesewas: number, inStock: boolean, compareAt?: number];
type Seed = [slug: string, name: string, category: string, description: string, variants: Variant[], image: string, isNew?: boolean];

const SEEDS: Seed[] = [
  // Electronics
  ["wireless-headphones-bluetooth", "Wireless Headphones (Bluetooth)", "electronics", "Over-ear Bluetooth headphones with soft cushions and up to 30 hours of battery life.", [["Black", 45000, true, 50000]], "wireless-headphones"],
  ["smartphone-128gb-4g", "Smartphone – 128GB (4G)", "electronics", "4G smartphone with a 6.5-inch display, 128 GB storage and dual SIM.", [["128GB", 165000, true, 179900]], "smartphone"],
  ["laptop-14-8gb-256gb", "Laptop – 14\" (8GB RAM, 256GB SSD)", "electronics", "Slim 14-inch laptop for work and school, with 8 GB RAM and a 256 GB SSD.", [["8GB / 256GB", 420000, true]], "laptop"],
  ["smart-watch-fitness-calls", "Smart Watch (Fitness & Calls)", "electronics", "Smart watch with heart-rate and step tracking, notifications and Bluetooth calls.", [["Silicone strap", 65000, true], ["Metal strap", 72000, true]], "smart-watch", true],
  // Home & Living
  ["three-seater-fabric-sofa", "3-Seater Fabric Sofa", "home-living", "Comfortable three-seater sofa with durable fabric and solid wooden legs.", [["Green", 580000, true]], "fabric-sofa"],
  ["bedside-table-lamp", "Bedside Table Lamp", "home-living", "Table lamp with a fabric shade and warm light for bedrooms and living rooms.", [["Standard", 28000, true]], "table-lamp"],
  ["cast-iron-casserole-pot-4l", "Enamelled Cast Iron Casserole Pot 4 L", "home-living", "Heavy enamelled cast iron pot with lid for stews, soups and jollof. Works on gas and electric stoves.", [["Orange", 75000, true, 89000]], "casserole-pot"],
  ["cotton-bedsheet-set-double", "Cotton Bedsheet Set (Double)", "home-living", "Soft cotton bedsheet set with two pillowcases.", [["Double", 32000, false]], "bedsheet-set"],
  // Fashion
  ["mens-chambray-shirt", "Men's Chambray Shirt", "fashion", "Light cotton chambray shirt for work and weekends.", [["M", 18000, true], ["L", 18000, true], ["XL", 18000, false]], "chambray-shirt"],
  ["womens-floral-print-dress", "Women's Floral Print Dress", "fashion", "Red midi dress in a floral print with a fitted waist.", [["Standard", 35000, true]], "print-dress"],
  ["canvas-low-top-sneakers", "Canvas Low-Top Sneakers", "fashion", "Everyday canvas sneakers with a cushioned rubber sole.", [["Burgundy", 52000, true, 60000]], "canvas-sneakers"],
  ["canvas-backpack", "Canvas Backpack", "fashion", "Hard-wearing canvas backpack with a padded laptop sleeve.", [["Standard", 26000, true]], "canvas-backpack"],
  // Beauty
  ["matte-lipstick", "Matte Lipstick", "beauty", "Long-lasting matte lipstick in a soft nude-pink shade.", [["Nude pink", 8500, true]], "lipstick"],
  ["eau-de-parfum-100ml", "Eau de Parfum 100 ml", "beauty", "Warm amber fragrance in a 100 ml glass bottle.", [["100 ml", 65000, true]], "perfume"],
  ["moisturising-body-cream-250ml", "Moisturising Body Cream 250 ml", "beauty", "Rich, fast-absorbing body cream for soft, hydrated skin.", [["250 ml", 6500, true]], "body-cream"],
  ["vitamin-c-face-serum-30ml", "Vitamin C Face Serum 30 ml", "beauty", "Brightening face serum in an amber glass dropper bottle.", [["30 ml", 12000, true]], "face-serum"],
  // Groceries
  ["jasmine-rice-5kg", "Jasmine Rice 5 kg", "groceries", "Fragrant long-grain jasmine rice in a resealable bag.", [["5 kg", 16500, true]], "rice"],
  ["extra-virgin-olive-oil-1l", "Extra Virgin Olive Oil 1 L", "groceries", "Cold-pressed olive oil for cooking and salads.", [["1 L", 14500, true]], "olive-oil"],
  ["fresh-tomatoes-1kg", "Fresh Tomatoes (1 kg)", "groceries", "Ripe, locally grown tomatoes.", [["1 kg", 3500, true]], "tomatoes"],
  ["ground-coffee-250g", "Ground Coffee 250 g", "groceries", "Medium-roast ground coffee for espresso and filter.", [["250 g", 9500, true, 11000]], "coffee"],
];

export const FIXTURE_PRODUCTS: CatalogProduct[] = SEEDS.map(([slug, name, categorySlug, description, variants, image, isNew], i) => {
  const category = FIXTURE_CATEGORIES.find((c) => c.slug === categorySlug)!;
  return {
    id: `fx-prod-${i + 1}`,
    slug,
    name,
    description,
    brand: null,
    categoryName: category.name,
    categorySlug,
    imageUrl: img(image),
    isNew: isNew ?? false,
    variants: variants.map(([vName, pesewas, inStock, compareAt], j) => ({
      id: `fx-var-${i + 1}-${j + 1}`,
      name: vName,
      sku: `ESPR-${String(i + 1).padStart(3, "0")}-${j + 1}`,
      pricePesewas: String(pesewas),
      compareAtPesewas: compareAt === undefined ? null : String(compareAt),
      inStock,
      attributes: {},
    })),
  };
});
