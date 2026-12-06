import { expect, test } from "@playwright/test";

test("home shows the demo label, category shortcuts and category sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Quality");
  await expect(page.getByText("Demo products and prices.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Shop by Category" })).toBeVisible();
  for (const name of ["Electronics", "Home & Living", "Fashion", "Beauty", "Groceries"]) {
    const section = page.getByRole("region", { name });
    await expect(section.locator("article")).toHaveCount(4);
    await expect(section.getByRole("link", { name: `View all ${name}` })).toBeVisible();
  }
  await expect(page.locator("main a[href^='/products/']").filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText(/GHS\s\d/).filter({ visible: true }).first()).toBeVisible();
});

test("smart search suggests products and opens the product page", async ({ page }) => {
  await page.goto("/");
  const box = page.getByRole("combobox", { name: "Search products" }).filter({ visible: true }).first();
  await box.fill("rice");
  const option = page.getByRole("option", { name: /Jasmine Rice/ });
  await expect(option).toBeVisible();
  await option.click();
  await expect(page).toHaveURL(/\/products\/jasmine-rice-5kg$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Jasmine Rice 5 kg");
});

test("search results page, filters and empty state", async ({ page }) => {
  await page.goto("/products?q=lotion");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("lotion");
  await expect(page.getByText("1 product")).toBeVisible();
  await page.goto("/products?q=zzzz-nothing");
  await expect(page.getByText("No products match your search")).toBeVisible();
  await page.goto("/products?category=home-living&stock=in&sort=price-asc");
  await expect(page.locator("main li a[href^='/products/']").first()).toHaveAttribute("href", "/products/bedside-table-lamp");
});

test("add to cart, change quantity, totals revalidated, checkout locked", async ({ page }) => {
  await page.goto("/products/smart-watch-fitness-calls");
  await page.locator("label").filter({ hasText: "Metal strap" }).click();
  await expect(page.getByRole("radio", { name: /Metal strap/ })).toBeChecked();
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();
  await page.getByRole("link", { name: "View cart" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByText("Smart Watch (Fitness & Calls)")).toBeVisible();
  await expect(page.getByRole("complementary").getByText(/1,440\.00/)).toBeVisible();
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await expect(page.getByRole("complementary").getByText(/2,160\.00/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Checkout" })).toBeDisabled();
  await page.reload();
  await expect(page.getByText("Smart Watch (Fitness & Calls)")).toBeVisible(); // persisted across refresh
  await page.getByRole("button", { name: /Remove Smart Watch/ }).click();
  await expect(page.getByText("Your cart is empty")).toBeVisible();
});

test("out-of-stock options cannot be added", async ({ page }) => {
  await page.goto("/products/cotton-bedsheet-set-double");
  await expect(page.getByRole("button", { name: "Out of stock" })).toBeDisabled();
});

test("account pages require sign-in", async ({ page }) => {
  await page.goto("/account/orders");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Forders/);
  await expect(page.getByRole("tab", { name: "Sign in" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Create account" }).click();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter your full name")).toBeVisible();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
});

test("unknown pages show a helpful not-found page and are not indexed", async ({ page }) => {
  // Streamed pages (with a loading state) keep HTTP 200 and mark not-found pages noindex.
  await page.goto("/products/does-not-exist");
  await expect(page.getByText("Page not found")).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  const res = await page.goto("/definitely-not-a-page");
  expect(res?.status()).toBe(404);
});

test("catalogue API validates input", async ({ request }) => {
  expect((await request.post("/api/catalog/variants", { data: { ids: "x" } })).status()).toBe(400);
  const ok = await request.post("/api/catalog/variants", { data: { ids: ["fx-var-1-1"] } });
  expect((await ok.json()).variants[0].pricePesewas).toBe("45000");
});

test("product cards add to cart, save items and show real discounts", async ({ page }) => {
  await page.goto("/");
  const featured = page.getByRole("region", { name: "Electronics" });
  await featured.getByRole("button", { name: "Add Wireless Headphones (Bluetooth) to cart" }).click();
  await expect(page.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();
  await expect(featured.getByText("-10%")).toBeVisible(); // GHS 500.00 -> GHS 450.00 compare-at price
  const save = featured.getByRole("button", { name: "Save Smart Watch (Fitness & Calls)" });
  await save.click();
  await expect(featured.getByRole("button", { name: "Remove Smart Watch (Fitness & Calls) from saved items" })).toHaveAttribute("aria-pressed", "true");
});

test("deals, categories and help pages", async ({ page }) => {
  await page.goto("/deals");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Deals");
  await expect(page.getByText("5 products")).toBeVisible();
  await page.goto("/categories");
  await expect(page.getByRole("link", { name: /Groceries/ })).toBeVisible();
  await page.goto("/help");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How can we help?");
});

test("phones get the deliver-to picker and bottom tabs", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout only");
  await page.goto("/");
  const tabs = page.getByRole("navigation", { name: "Shortcuts" });
  await expect(tabs.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: /Deliver to Accra, Ghana/ }).click();
  await page.getByRole("button", { name: "Kumasi" }).click();
  await expect(page.getByRole("button", { name: /Deliver to Kumasi, Ghana/ })).toBeVisible();
  await tabs.getByRole("link", { name: "Deals" }).click();
  await expect(page).toHaveURL(/\/deals$/);
});
