import { expect, test } from "@playwright/test";

// Local-currency prices are switched off for now (owner 2026-12-24, LOCAL_PRICES_ON in
// src/components/shared/local-price.tsx): every visitor sees US dollars only.
test.describe("dollars only", () => {
  test.use({ extraHTTPHeaders: { "x-vercel-ip-country": "KE" } });

  test("a visitor in Kenya sees dollars only, with no currency picker", async ({ page }) => {
    await page.goto("/products");
    await expect(page.getByText(/^\$\d/).first()).toBeVisible();
    await expect(page.getByTestId("local-price")).toHaveCount(0);
    await expect(page.getByLabel("Show prices in")).toHaveCount(0);
  });

  test("a discounted card shows its previous price struck through in dollars, never the word from", async ({ page }) => {
    await page.goto("/deals");
    const card = page.locator("article:has([data-testid=card-stock])").first();
    await expect(card.locator("s")).toContainText(/^Was \$\d/);
    await expect(page.locator("article").getByText(/^from$/i)).toHaveCount(0);
  });
});
