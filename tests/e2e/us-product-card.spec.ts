import { expect, test } from "@playwright/test";

// Compact product card (owner 2026-12-24): 4px gaps, rows of equal height, real stock and prices.
for (const path of ["/", "/products", "/deals"]) {
  test(`product cards on ${path} are compact and aligned`, async ({ page }) => {
    await page.goto(path);
    const grid = page.locator("ul:has([data-testid=card-stock])").first();
    await expect(grid).toBeVisible();
    const gaps = await grid.evaluate((ul) => { const s = getComputedStyle(ul); return [s.columnGap, s.rowGap]; });
    expect(gaps).toEqual(["4px", "4px"]);

    const cards = grid.locator(":scope > li > article");
    const first = cards.first();
    await expect(first.getByTestId("card-stock")).toHaveText(/^(In stock|Out of stock)$/);
    await expect(first.getByRole("button", { name: /add .* to cart/i }).or(first.getByRole("link", { name: /choose options/i })).or(first.getByRole("button", { name: "Out of stock" }))).toBeVisible();

    // Cards that share a row have the same height, with stock lines and buttons on the same line.
    const boxes = await cards.evaluateAll((els) => els.slice(0, 2).map((a) => {
      const r = a.getBoundingClientRect();
      const stock = a.querySelector("[data-testid=card-stock]")!.getBoundingClientRect();
      return { top: Math.round(r.top), height: Math.round(r.height), stock: Math.round(stock.top - r.top) };
    }));
    if (boxes.length === 2 && boxes[0]!.top === boxes[1]!.top) {
      expect(boxes[0]!.height).toBe(boxes[1]!.height);
      expect(boxes[0]!.stock).toBe(boxes[1]!.stock);
    }
  });
}

test("a discounted card shows the badge and the struck original price from the catalogue", async ({ page }) => {
  await page.goto("/deals");
  const card = page.locator("article:has([data-testid=card-stock])").first();
  await expect(card.getByText(/^-\d+%$/)).toBeVisible();
  await expect(card.locator("s")).toContainText(/^Was \$/);
});

test("the preview notice is shown above the storefront before launch", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("note", { name: "Store status" })).toContainText("Preview store: we're not open yet");
});
