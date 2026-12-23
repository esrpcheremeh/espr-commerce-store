import { expect, test } from "@playwright/test";

// The admin product editor in the US store: US dollars, US SKUs, no Ghana wording.
test("product editor uses US dollars and US SKUs", async ({ page }) => {
  await page.goto("/admin/products/fx-prod-1/edit");
  await expect(page.getByText("Price (USD)")).toBeVisible();
  await page.getByLabel(/^Price/).fill("129.99");
  await page.getByRole("button", { name: /Options & specifications/ }).click();
  await page.getByLabel(/This product comes in options/).check();
  await expect(page.getByLabel("SKU").last()).toHaveValue(/^[A-Z0-9]+-US-\d{3}-\d{2}$/);
  await expect(page.locator("body")).not.toContainText(/GH₵|GHS|cedi|pesewa|Ghana/i);
  await page.getByRole("button", { name: /More settings/ }).click();
  await expect(page.getByLabel("Weight (lb)")).toBeVisible(); // US units
  await expect(page.getByText("Box size (in)")).toBeVisible();
  await page.getByTestId("editor-next").click();
  await expect(page.getByText("2 options priced")).toBeVisible(); // a new option starts from the first option's price
  await expect(page.getByText("$129.99").first()).toBeVisible();
});
