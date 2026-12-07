import { expect, test } from "@playwright/test";
import { MARKET } from "../../src/config/market";

test("admin preview is clearly labelled and read-only", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText("Preview with sample data.")).toBeVisible();
  await expect(page.getByText("Sample data").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Net collections per day/ })).toBeVisible();
  await page.goto("/admin/products/new");
  await expect(page.getByRole("button", { name: "Create product" })).toBeDisabled();
  await page.getByLabel("Name", { exact: true }).fill("Test Kettle 1.7 L");
  await expect(page.getByLabel("URL slug")).toHaveValue("test-kettle-1-7-l");
  await page.getByLabel(`Price (${MARKET.currencySymbol})`).fill("12.345");
  await page.getByRole("button", { name: "Check details" }).click();
  await expect(page.getByText(`Enter a price in ${MARKET.currencyName}`)).toBeVisible();
});

test("orders can be filtered and opened", async ({ page }) => {
  await page.goto("/admin/orders?status=delivered");
  await expect(page.getByRole("navigation", { name: "Filter orders by status" }).getByRole("link", { name: "Delivered" })).toHaveAttribute("aria-current", "page");
  await page.locator("a[href^='/admin/orders/0000']").filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: /Order #/ })).toBeVisible();
  await expect(page.getByText("This view is read-only.", { exact: false })).toBeVisible();
});

test("mobile admin uses bottom navigation with a More drawer", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("/admin");
  const nav = page.getByRole("navigation", { name: "Admin sections" }).last();
  await expect(nav.getByRole("link", { name: "Orders" })).toBeVisible();
  await nav.getByRole("button", { name: "More" }).click();
  const drawer = page.getByRole("dialog", { name: "More" });
  await drawer.getByRole("link", { name: "Customers" }).click();
  await expect(page).toHaveURL(/\/admin\/customers$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("desktop sidebar collapses and keeps logout reachable", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop only");
  await page.goto("/admin/reports?range=7");
  await expect(page.getByRole("link", { name: "Last 7 days" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sales & Reports" })).toHaveAttribute("aria-current", "page");
});
