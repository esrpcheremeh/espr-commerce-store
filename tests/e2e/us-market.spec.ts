import { expect, test, type Page } from "@playwright/test";

// Runs on the US market build (playwright.config.ts: us-desktop, us-tablet, us-mobile on :3102).
// No database there, so orders are kept on the device; the database rules (prices, stock never
// below zero, one order per checkout key) are covered by supabase/tests.

async function addToCart(page: Page, slug = "wireless-headphones-bluetooth", count = 1) {
  await page.goto(`/products/${slug}`);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("link", { name: `Cart, ${count} item${count === 1 ? "" : "s"}` })).toBeVisible();
}

async function fillDelivery(page: Page) {
  await page.getByLabel("Full name").fill("Jane Doe");
  await page.getByLabel("Email").fill("Jane.Doe@Example.com");
  await page.getByLabel("Phone number").fill("2125550123");
  await page.getByLabel("Street address").fill("123 Main St");
  await page.getByRole("combobox", { name: "City" }).fill("Springfield");
  await page.getByLabel("State").selectOption("IL");
  await page.getByRole("combobox", { name: "ZIP code" }).fill("62701");
}

const next = (page: Page) => page.getByTestId("step-next");
const stepHeading = (page: Page) => page.locator("#step-title");
const storedOrders = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("espr.orders.v1") ?? "[]") as { number: string }[]);

test("guided checkout: cart → delivery → payment → review → order placed and tracked", async ({ page }) => {
  await addToCart(page);
  await page.goto("/cart");
  await expect(page.getByRole("navigation", { name: "Checkout progress" })).toBeVisible();
  await page.getByRole("link", { name: "Continue to delivery" }).click();

  await expect(page).toHaveURL(/\/checkout$/);
  await expect(stepHeading(page)).toHaveText("Delivery information");
  await expect(page.getByText("Step 2 of 4")).toBeVisible();
  await expect(page.locator("[aria-current=step]")).toContainText("Delivery");
  await expect(page.getByText("Mobile Money")).toHaveCount(0);

  // Next checks the step and points at the first problem.
  await next(page).click();
  for (const msg of ["Enter the name of the person receiving the order", "Enter your email address, e.g. name@example.com", "Enter a US phone number, e.g. (212) 555-0123", "Enter the street address, e.g. 123 Main St", "Enter the city", "Choose the state", "Enter a 5-digit ZIP code, e.g. 10001"]) {
    await expect(page.getByText(msg)).toBeVisible();
  }
  await expect(page.getByLabel("Full name")).toBeFocused();

  await fillDelivery(page);
  await expect(page.getByTestId("shipping-method")).toContainText("Free");
  await next(page).click();

  await expect(page).toHaveURL(/step=payment$/);
  await expect(stepHeading(page)).toHaveText("Payment");
  await expect(stepHeading(page)).toBeFocused();
  await expect(page.getByLabel("Card number")).toHaveValue("4242 4242 4242 4242");
  await expect(page.getByLabel("Expiry (MM / YY)")).toHaveValue(/^12 \/ \d{2}$/);
  await expect(page.getByLabel("Security code (CVC)")).toHaveValue("123");
  await next(page).click();

  await expect(page).toHaveURL(/step=review$/);
  await expect(stepHeading(page)).toHaveText("Review and place order");
  await expect(page.getByTestId("review-card")).toHaveText("Visa ending 4242");
  await expect(page.getByText("Springfield, IL 62701")).toBeVisible();
  await expect(page.getByText("jane.doe@example.com")).toBeVisible();
  await expect(page.getByTestId("checkout-total").first()).toHaveText("$450.00");
  await page.getByTestId("place-order").click();

  await expect(page.getByRole("dialog")).toContainText(/Contacting the card network|Authorizing Visa ending 4242|Payment approved/);
  await expect(page).toHaveURL(/\/track\?order=ES\d{10}&new=1/, { timeout: 15_000 });
  await expect(page.getByText("Thank you, Jane! Your order is confirmed.")).toBeVisible();
  expect(await storedOrders(page)).toHaveLength(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("espr.cart.v1") ?? "{}").lines ?? [])).toHaveLength(0);
});

test("navigation: Back, Next, browser back and reload keep what was entered", async ({ page }) => {
  await addToCart(page);
  await page.goto("/checkout");
  await fillDelivery(page);
  await next(page).click();
  await expect(stepHeading(page)).toHaveText("Payment");

  await page.getByRole("button", { name: "Back" }).click();
  await expect(stepHeading(page)).toHaveText("Delivery information");
  await expect(page.getByLabel("Full name")).toHaveValue("Jane Doe");
  await expect(page.getByLabel("Email")).toHaveValue("Jane.Doe@Example.com");
  await expect(page.getByLabel("Phone number")).toHaveValue("(212) 555-0123");
  await expect(page.getByLabel("State")).toHaveValue("IL");

  await next(page).click();
  await next(page).click();
  await expect(stepHeading(page)).toHaveText("Review and place order");
  await page.goBack();
  await expect(stepHeading(page)).toHaveText("Payment");
  await page.goForward();
  await expect(stepHeading(page)).toHaveText("Review and place order");

  // Edit from Review goes straight to that step.
  await page.getByRole("button", { name: "Edit" }).first().click();
  await expect(stepHeading(page)).toHaveText("Delivery information");
  await expect(page.getByRole("combobox", { name: "ZIP code" })).toHaveValue("62701");

  // A reload keeps the step and the details (card details are never stored).
  await next(page).click();
  await page.reload();
  await expect(stepHeading(page)).toHaveText("Payment");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Street address")).toHaveValue("123 Main St");

  // Back from Delivery returns to the cart.
  await page.getByRole("link", { name: "Cart" }).last().click();
  await expect(page).toHaveURL(/\/cart$/);
});

test("payment failure: a declined card places no order and leads back to payment", async ({ page }) => {
  await addToCart(page);
  await page.goto("/checkout");
  await fillDelivery(page);
  await next(page).click();

  // Real card numbers are refused before review.
  await page.getByLabel("Card number").fill("4111111111111111");
  await next(page).click();
  await expect(page.getByText("This card can't be accepted. Use 4242 4242 4242 4242.")).toBeVisible();
  await expect(stepHeading(page)).toHaveText("Payment");

  await page.getByLabel("Card number").fill("4000000000000002");
  await next(page).click();
  await page.getByTestId("place-order").click();
  await expect(page.locator("[data-checkout-step]").getByRole("alert")).toContainText("was declined");
  await expect(page.locator("[data-checkout-step]").getByRole("alert")).toContainText("You haven't been charged.");
  expect(await storedOrders(page)).toHaveLength(0);

  await page.getByRole("button", { name: "Change payment" }).click();
  await expect(stepHeading(page)).toHaveText("Payment");
  await page.getByLabel("Card number").fill("4242424242424242");
  await next(page).click();
  await page.getByTestId("place-order").click();
  await expect(page).toHaveURL(/\/track\?order=ES\d{10}/, { timeout: 15_000 });
  expect(await storedOrders(page)).toHaveLength(1);
});

test("insufficient stock: a sold-out item is removed from the cart automatically, with no Update cart step", async ({ page }) => {
  await addToCart(page);
  await addToCart(page, "bedside-table-lamp", 2);
  // The lamp sells out after it was added to the cart.
  await page.route("**/api/catalog/variants", async (route) => {
    const res = await route.fetch();
    const body = (await res.json()) as { variants: { productSlug: string; inStock: boolean }[] };
    body.variants = body.variants.map((v) => (v.productSlug === "bedside-table-lamp" ? { ...v, inStock: false } : v));
    await route.fulfill({ response: res, json: body });
  });
  await page.goto("/checkout");
  await expect(page.getByRole("status").filter({ hasText: "Your cart was updated" })).toContainText("Bedside Table Lamp sold out and was removed.");
  await expect(page.getByRole("link", { name: "Update cart" })).toHaveCount(0);
  await expect(page.getByTestId("checkout-total").first()).toHaveText("$450.00");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("espr.cart.v1") ?? "{}") as { lines: { productSlug: string }[] });
  expect(saved.lines.map((l) => l.productSlug)).toEqual(["wireless-headphones-bluetooth"]);
  await fillDelivery(page);
  await next(page).click();
  await next(page).click();
  await expect(page.locator("[data-checkout-step=review]")).not.toContainText("Bedside Table Lamp");
  await page.getByTestId("place-order").click();
  await expect(page).toHaveURL(/\/track\?order=ES\d{10}/, { timeout: 15_000 });
  const [order] = (await page.evaluate(() => JSON.parse(localStorage.getItem("espr.orders.v1") ?? "[]"))) as { lines: { productSlug: string }[] }[];
  expect(order!.lines.map((l) => l.productSlug)).toEqual(["wireless-headphones-bluetooth"]);
});

test("everything sold out: the cart empties itself and says why", async ({ page }) => {
  await addToCart(page);
  await page.route("**/api/catalog/variants", async (route) => {
    const res = await route.fetch();
    const body = (await res.json()) as { variants: { inStock: boolean }[] };
    await route.fulfill({ response: res, json: { variants: body.variants.map((v) => ({ ...v, inStock: false })) } });
  });
  await page.goto("/checkout");
  await expect(page.getByRole("status").filter({ hasText: "Your cart was updated" })).toContainText("sold out and was removed.");
  await expect(page.getByText("Your cart is empty")).toBeVisible();
  await expect(page.getByRole("link", { name: "Start shopping" })).toBeVisible();
});

test("duplicate submission: tapping Place order twice makes one order", async ({ page }) => {
  await addToCart(page);
  await page.goto("/checkout");
  await fillDelivery(page);
  await next(page).click();
  await next(page).click();
  await page.getByTestId("place-order").dblclick();
  await expect(page.getByTestId("place-order")).toBeDisabled();
  await expect(page).toHaveURL(/\/track\?order=ES\d{10}/, { timeout: 15_000 });
  expect(await storedOrders(page)).toHaveLength(1);
});

test("US checkout address: city, state and ZIP codes suggest as you type", async ({ page }) => {
  await addToCart(page);
  await page.goto("/checkout");

  const city = page.getByRole("combobox", { name: "City" });
  await city.fill("p");
  await expect(page.getByRole("option", { name: "Pennsylvania (state)" })).toBeVisible();
  await city.fill("phil");
  await page.getByRole("option", { name: "Philadelphia, Pennsylvania" }).click();
  await expect(city).toHaveValue("Philadelphia");
  await expect(page.getByLabel("State")).toHaveValue("PA");

  // Philadelphia has many ZIP codes: the ZIP field is next, with that city's codes first.
  const zip = page.getByRole("combobox", { name: "ZIP code" });
  await expect(zip).toBeFocused();
  await zip.fill("1910");
  await expect(page.getByRole("listbox").getByRole("option").first()).toHaveAccessibleName(/^1910\d, Philadelphia, Pennsylvania$/);
  await zip.press("ArrowDown");
  await zip.press("Enter");
  await expect(zip).toHaveValue(/^1910\d$/);

  // A ZIP code alone fills the city and state.
  await zip.fill("10001");
  await page.getByRole("option", { name: "10001, New York, New York" }).click();
  await expect(city).toHaveValue("New York");
  await expect(page.getByLabel("State")).toHaveValue("NY");
});

test("layout: no sideways scrolling and the step controls stay on screen", async ({ page }) => {
  await addToCart(page);
  await page.goto("/checkout");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const box = await next(page).boundingBox();
  const viewport = page.viewportSize()!;
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
  expect(box!.height).toBeLessThanOrEqual(56);
});
