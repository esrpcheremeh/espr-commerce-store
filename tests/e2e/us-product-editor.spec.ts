import { expect, test } from "@playwright/test";

// The admin product editor in the US store: US dollars, US SKUs, no Ghana wording.
test("product editor uses US dollars and US SKUs", async ({ page }) => {
  await page.goto("/admin/products/fx-prod-1/edit?step=3");
  const price = page.getByLabel("Price ($)").first();
  await price.fill("129.99");
  await expect(page.getByText("Shoppers see $129.99")).toBeVisible();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.getByRole("button", { name: "Add option" }).click();
  await expect(page.getByLabel("SKU").last()).toHaveValue(/^[A-Z0-9]+-US-\d{3}-\d{2}$/);
  await expect(page.locator("body")).not.toContainText(/GH₵|GHS|cedi|pesewa|Ghana/i);
  await page.getByTestId("editor-next").click();
  await page.getByTestId("editor-next").click();
  await expect(page.getByLabel("Weight (lb)")).toBeVisible(); // US units
  await expect(page.getByText("Package size (in)")).toBeVisible();
  await page.getByTestId("editor-next").click();
  await expect(page.getByText("2 options with a price")).toBeVisible(); // a new option starts from the last option's price
  await expect(page.getByText("$129.99").first()).toBeVisible();
});
