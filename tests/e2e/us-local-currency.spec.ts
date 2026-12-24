import { expect, test } from "@playwright/test";

// Prices follow the visitor's location: an approximate local figure beside the real, charged price.
test.describe("local currency", () => {
  test.use({ extraHTTPHeaders: { "x-vercel-ip-country": "KE" } });

  test("a visitor in Kenya sees approximate shillings beside dollars, and can switch", async ({ page }) => {
    await page.goto("/products");
    const first = page.getByTestId("local-price").first();
    await expect(first).toContainText(/≈ KES/);
    await expect(page.getByText(/^\$\d/).first()).toBeVisible(); // the charged price stays visible
    const picker = page.getByLabel("Show prices in");
    await expect(picker).toHaveValue("auto");
    await expect(page.getByText(/Approximate, at .* rates from/)).toBeVisible();
    await picker.selectOption("EUR");
    await expect(first).toContainText(/≈ €/);
    await picker.selectOption("off");
    await expect(page.getByTestId("local-price")).toHaveCount(0);
    await picker.selectOption("auto");
    await expect(page.getByTestId("local-price").first()).toContainText(/≈ KES/);
  });

  test("a discounted card shows its original price struck through in dollars, never the word from", async ({ page }) => {
    await page.goto("/deals");
    const card = page.locator("article:has([data-testid=card-stock])").first();
    await expect(card.getByTestId("local-price")).toContainText(/≈ KES/);
    await expect(card.locator("s")).toContainText(/^Was \$\d/);
    await expect(page.locator("article").getByText(/^from$/i)).toHaveCount(0);
  });
});

test("without a known location only dollars are shown", async ({ page }) => {
  await page.goto("/products");
  await expect(page.getByText(/^\$\d/).first()).toBeVisible();
  await expect(page.getByTestId("local-price")).toHaveCount(0);
});
