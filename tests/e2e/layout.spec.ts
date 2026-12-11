import { expect, test } from "@playwright/test";

// DESIGN_SYSTEM.md test widths. No page may scroll horizontally at any of them.
const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440];
const PAGES = [
  "/", "/products", "/products?q=rice", "/unsubscribe", "/categories/electronics", "/products/smart-watch-fitness-calls", "/cart", "/checkout", "/login", "/signup", "/forgot-password", "/reset-password", "/track", "/deals", "/categories", "/help", "/privacy", "/terms", "/shipping", "/returns", "/about", "/contact",
  "/admin", "/admin/orders", "/admin/orders/00000000-0000-4000-8000-000000000001", "/admin/products", "/admin/products/new", "/admin/marketing", "/admin/marketing?show=all",
  "/admin/categories", "/admin/inventory", "/admin/customers", "/admin/reports", "/admin/settings",
];

for (const width of WIDTHS) {
  test(`no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of PAGES) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} overflows by ${overflow}px at ${width}px`).toBeLessThanOrEqual(0);
    }
  });
}
