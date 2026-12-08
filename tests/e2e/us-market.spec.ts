import { expect, test } from "@playwright/test";
import { MARKET } from "../../src/config/market";

// Runs against a build with NEXT_PUBLIC_MARKET=us (prepared in code; orders not yet accepted).
test.skip(MARKET.id !== "us", "US market build only");

test("US market: dollar prices, US address and phone, ordering not yet open", async ({ page }) => {
  await page.goto("/products/wireless-headphones-bluetooth");
  await expect(page.getByText(/\$\d/).first()).toBeVisible();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();
  await page.goto("/checkout");

  await expect(page.getByRole("heading", { name: "Shipping address" })).toBeVisible();
  await expect(page.getByText("Mobile Money")).toHaveCount(0);
  await expect(page.getByText("Send me deals and reminders on WhatsApp")).toHaveCount(0);
  await expect(page.getByText("Sales tax", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Place order" }).click();
  for (const msg of ["Enter the street address, e.g. 123 Main St", "Enter the city", "Choose the state", "Enter a 5-digit ZIP code, e.g. 10001", "Enter a US phone number, e.g. (212) 555-0123"]) {
    await expect(page.getByText(msg)).toBeVisible();
  }

  await page.getByLabel("Street address").fill("123 Main St");
  await page.getByLabel("City").fill("Springfield");
  await page.getByLabel("State").selectOption("IL");
  await page.getByLabel("ZIP code").fill("627011234");
  await page.getByLabel("ZIP code").blur();
  await expect(page.getByLabel("ZIP code")).toHaveValue("62701-1234");
  await page.getByLabel("Full name").fill("Jane Doe");
  await page.getByLabel("Phone number").fill("2125550123");
  await page.getByLabel("Phone number").blur();
  await expect(page.getByLabel("Phone number")).toHaveValue("(212) 555-0123");
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.getByText("Online ordering opens soon")).toBeVisible();
  await expect(page).toHaveURL(/\/checkout$/);
});
