import { expect, test } from "@playwright/test";

test("home shows the sample-catalogue label, categories and featured products", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Preview: sample catalogue.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("delivered across Ghana");
  await expect(page.getByRole("heading", { name: "Featured products" })).toBeVisible();
  await expect(page.locator("main a[href^='/products/']").first()).toBeVisible();
  await expect(page.getByText(/GH₵|GHS/).first()).toBeVisible();
});

test("smart search suggests products and opens the product page", async ({ page }) => {
  await page.goto("/");
  const box = page.getByRole("combobox", { name: "Search products" }).filter({ visible: true }).first();
  await box.fill("rice");
  const option = page.getByRole("option", { name: /Rice Cooker/ });
  await expect(option).toBeVisible();
  await option.click();
  await expect(page).toHaveURL(/\/products\/rice-cooker-1-8l$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rice Cooker 1.8 L");
});

test("search results page, filters and empty state", async ({ page }) => {
  await page.goto("/products?q=flask");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("flask");
  await expect(page.getByText("1 product")).toBeVisible();
  await page.goto("/products?q=zzzz-nothing");
  await expect(page.getByText("No products match your search")).toBeVisible();
  await page.goto("/products?category=electronics&stock=in&sort=price-asc");
  await expect(page.locator("main li a[href^='/products/']").first()).toHaveAttribute("href", "/products/usb-c-fast-charger-25w");
});

test("add to cart, change quantity, totals revalidated, checkout locked", async ({ page }) => {
  await page.goto("/products/usb-c-fast-charger-25w");
  await page.getByRole("radio", { name: /With 1m cable/ }).check({ force: true });
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();
  await page.getByRole("link", { name: "View cart" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByText("USB-C Fast Charger 25W")).toBeVisible();
  await expect(page.getByRole("complementary").getByText(/240\.00/)).toBeVisible();
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await expect(page.getByRole("complementary").getByText(/360\.00/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Checkout" })).toBeDisabled();
  await page.reload();
  await expect(page.getByText("USB-C Fast Charger 25W")).toBeVisible(); // persisted across refresh
  await page.getByRole("button", { name: /Remove USB-C/ }).click();
  await expect(page.getByText("Your cart is empty")).toBeVisible();
});

test("out-of-stock options cannot be added", async ({ page }) => {
  await page.goto("/products/power-bank-20000mah");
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
  expect((await ok.json()).variants[0].pricePesewas).toBe("18500");
});
