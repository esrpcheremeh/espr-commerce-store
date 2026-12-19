import { expect, test } from "@playwright/test";

// Fixtures off (production-like): no sample data, admin requires a verified admin session.
test("admin routes redirect anonymous visitors to sign in", async ({ page }) => {
  for (const path of ["/admin", "/admin/orders", "/admin/customers", "/admin/reports"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login\?next=(%2F|\/)admin/);
  }
});

test("storefront shows honest empty states without fixtures", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Preview: sample catalogue.")).toHaveCount(0);
  await expect(page.getByText("Our catalogue is being prepared")).toBeVisible();
  await page.goto("/products");
  await expect(page.getByText("No products yet")).toBeVisible();
});

test("login rejects open redirects", async ({ page }) => {
  await page.goto("/login?next=https://evil.example");
  await expect(page.getByRole("heading", { name: "Welcome" })).toBeVisible();
});

test("admin invite links: signed-out visitors are sent to sign in or create an account with the link kept", async ({ page }) => {
  const token = "a".repeat(64);
  await page.goto(`/join/${token}`);
  await expect(page.getByRole("heading", { name: "You are invited to the dashboard" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create account" })).toHaveAttribute("href", `/signup?next=%2Fjoin%2F${token}`);
  await expect(page.getByRole("link", { name: "I already have an account" })).toHaveAttribute("href", `/login?next=%2Fjoin%2F${token}`);
  await page.goto("/join/not-a-link");
  await expect(page.getByRole("heading", { name: "This invite link is not valid" })).toBeVisible();
});
