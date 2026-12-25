import { expect, test, type Page } from "@playwright/test";

// Runs on the US market build (playwright.config.ts: us-desktop, us-tablet, us-mobile on :3102).
// No database there, so orders are kept on the device; the database rules (prices, stock never
// below zero, one order per checkout key) are covered by supabase/tests.

async function addToCart(page: Page, slug = "wireless-headphones-bluetooth", count = 1) {
  await page.goto(`/products/${slug}`);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("link", { name: `Cart, ${count} item${count === 1 ? "" : "s"}` })).toBeVisible();
}

async function fillContact(page: Page) {
  await page.getByLabel("Full name").fill("Jane Doe");
  await page.getByLabel("Email", { exact: true }).fill("Jane.Doe@Example.com");
  await page.getByLabel("Phone number").fill("2125551234");
}

async function fillAddress(page: Page) {
  await page.getByLabel("Street address").fill("123 Main St");
  await page.getByRole("combobox", { name: "City" }).fill("Springfield");
  await page.getByLabel("State").selectOption("IL");
  await page.getByRole("combobox", { name: "ZIP code" }).fill("62701");
}

/** Contact, then the address: leaves the shopper on the Delivery step with everything filled in. */
async function fillDelivery(page: Page) {
  await fillContact(page);
  await page.getByTestId("step-next").click();
  await expect(page.locator("#step-title")).toHaveText("Delivery address");
  await fillAddress(page);
}

const next = (page: Page) => page.getByTestId("step-next");
const stepHeading = (page: Page) => page.locator("#step-title");
const storedOrders = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("espr.orders.v1") ?? "[]") as { number: string }[]);

test("continue to checkout responds at once, even while prices are still being checked", async ({ page }) => {
  await addToCart(page);
  // A slow price and stock check (mobile data, a server waking up) must not hold the customer back.
  await page.route("**/api/catalog/variants", async (route) => { await new Promise((r) => setTimeout(r, 4000)); await route.continue(); });
  await page.goto("/cart");
  const go = page.getByRole("link", { name: "Continue to checkout" });
  await expect(go).toBeVisible({ timeout: 1500 });
  await go.click();
  await expect(page).toHaveURL(/\/checkout$/, { timeout: 1500 });
  await expect(stepHeading(page)).toHaveText("Contact information", { timeout: 1500 });
});

test("guided checkout: contact → delivery → payment → review → confirmation, receipt and tracking", async ({ page }) => {
  await addToCart(page);
  await page.goto("/cart");
  await expect(page.getByRole("navigation", { name: "Checkout progress" })).toHaveCount(0);
  await page.getByRole("link", { name: "Continue to checkout" }).click();

  await expect(page).toHaveURL(/\/checkout$/);
  await expect(stepHeading(page)).toHaveText("Contact information");
  await expect(page.getByText("Step 1 of 4")).toBeVisible();
  await expect(page.locator("[aria-current=step]")).toContainText("Contact");
  await expect(page.getByText("Mobile Money")).toHaveCount(0);

  // Next checks the step and points at the first problem.
  await next(page).click();
  for (const msg of ["Enter the name of the person receiving the order", "Enter your email address, e.g. name@example.com", "Enter a 10-digit US phone number"]) {
    await expect(page.getByText(msg)).toBeVisible();
  }
  await expect(page.getByLabel("Full name")).toBeFocused();

  // The phone formats as it is typed; a valid number says only what was checked.
  await fillContact(page);
  await expect(page.getByLabel("Phone number")).toHaveValue("(212) 555-1234");
  await expect(page.getByTestId("phone-valid")).toHaveText("Valid US number");
  await next(page).click();

  await expect(page).toHaveURL(/step=delivery$/);
  await expect(stepHeading(page)).toHaveText("Delivery address");
  await next(page).click();
  for (const msg of ["Enter the street address, e.g. 123 Main St", "Enter the city", "Choose the state", "Enter a 5-digit ZIP code, e.g. 10001"]) {
    await expect(page.getByText(msg)).toBeVisible();
  }
  await fillAddress(page);
  await expect(page.getByTestId("zip-match")).toHaveText("ZIP code matches Springfield, IL");
  await expect(page.getByTestId("shipping-method")).toContainText("Free");
  await expect(page.getByTestId("shipping-method")).toContainText("3–5 business days");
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
  await expect(page.getByText(/jane\.doe@example\.com/)).toBeVisible();
  await expect(page.getByTestId("checkout-total").first()).toHaveText("$450.00");
  await expect(page.getByTestId("place-order")).toContainText("Place order · $450.00");
  await page.getByTestId("place-order").click();

  await expect(page.getByRole("dialog")).toContainText(/Contacting the card network|Authorizing Visa ending 4242|Payment approved/);
  await expect(page).toHaveURL(/\/track\?order=ES\d{10}&new=1/, { timeout: 15_000 });
  const confirmation = page.getByTestId("order-confirmation");
  await expect(confirmation).toContainText("Thank you, Jane! Your order is confirmed.");
  await expect(confirmation).toContainText(/Arrives \w{3}, \w{3} \d{1,2} – \w{3}, \w{3} \d{1,2}/);
  await expect(page.getByTestId("tracking-headline")).toHaveText(/^Arriving /);
  await expect(page.getByTestId("order-statuses")).toContainText("Payment: Paid");
  // Delivery summary, six-stage vertical timeline, no carrier named before it ships, details on demand.
  const summary = page.getByTestId("delivery-summary");
  await expect(summary).toContainText("Estimated delivery");
  await expect(summary).toContainText("Delivering to");
  await expect(page.getByTestId("carrier")).toHaveText("Assigned when it ships");
  const timeline = page.getByRole("list", { name: "Order progress" });
  for (const stage of ["Ordered", "Preparing", "Shipped", "In transit", "Out for delivery", "Delivered"]) await expect(timeline).toContainText(stage);
  const details = page.getByTestId("order-details");
  await expect(details.getByText("Delivery address")).toBeHidden();
  await details.locator("summary").click();
  await expect(details.getByText("Delivery address")).toBeVisible();
  await expect(page.getByTestId("order-actions").getByRole("link", { name: "Contact support" })).toBeVisible();
  expect(await storedOrders(page)).toHaveLength(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("espr.cart.v1") ?? "{}").lines ?? [])).toHaveLength(0);
  expect(await page.evaluate(() => sessionStorage.getItem("espr.checkout.v1"))).toBeNull();

  // The receipt is its own page: one receipt, print and PDF.
  await confirmation.getByRole("link", { name: "View receipt" }).click();
  await expect(page).toHaveURL(/\/track\/receipt\?order=ES\d{10}$/);
  await expect(page.getByRole("heading", { name: "Receipt" })).toBeVisible();
  await expect(page.getByTestId("receipt-total")).toHaveText("$450.00");
  await expect(page.getByTestId("receipt-status")).toHaveText("Paid");
  await expect(page.getByTestId("receipt-number")).toHaveText(/^R-ES\d{10}$/);
  await expect(page.getByRole("button", { name: "Print", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save as PDF" })).toBeVisible();
  await expect(page.getByRole("button", { name: /receipt printer \(80 mm\)/ })).toBeVisible();
});

test("contact and address checks: reserved phone numbers and a ZIP code from another city", async ({ page }) => {
  await addToCart(page);
  await page.goto("/checkout");
  await page.getByLabel("Phone number").fill("2125550150");
  await expect(page.getByText(/555-01XX numbers are reserved/)).toBeVisible();
  await expect(page.getByTestId("phone-valid")).toHaveCount(0);
  await page.getByLabel("Phone number").fill("9112345678");
  await expect(page.getByText("That area code isn't in service in the US. Check the number")).toBeVisible();

  await fillDelivery(page);
  await page.getByRole("combobox", { name: "ZIP code" }).fill("10001");
  await page.getByRole("combobox", { name: "ZIP code" }).press("Escape");
  await expect(page.getByTestId("zip-mismatch")).toContainText("ZIP code 10001 is in New York, NY.");
  await next(page).click();
  await expect(page.getByText(/This ZIP code is in New York, NY/)).toBeVisible();
  await expect(stepHeading(page)).toHaveText("Delivery address");
  await page.getByRole("button", { name: "Use New York, NY" }).click();
  await expect(page.getByRole("combobox", { name: "City" })).toHaveValue("New York");
  await expect(page.getByLabel("State")).toHaveValue("NY");
  await expect(page.getByTestId("zip-match")).toBeVisible();
  await next(page).click();
  await expect(stepHeading(page)).toHaveText("Payment");
});

test("navigation: Back, Next, browser back and reload keep what was entered", async ({ page }) => {
  await addToCart(page);
  await page.goto("/checkout");
  await fillDelivery(page);
  await next(page).click();
  await expect(stepHeading(page)).toHaveText("Payment");

  await page.getByRole("button", { name: "Back" }).click();
  await expect(stepHeading(page)).toHaveText("Delivery address");
  await expect(page.getByLabel("State")).toHaveValue("IL");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(stepHeading(page)).toHaveText("Contact information");
  await expect(page.getByLabel("Full name")).toHaveValue("Jane Doe");
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue("Jane.Doe@Example.com");
  await expect(page.getByLabel("Phone number")).toHaveValue("(212) 555-1234");
  await next(page).click();

  await next(page).click();
  await next(page).click();
  await expect(stepHeading(page)).toHaveText("Review and place order");
  await page.goBack();
  await expect(stepHeading(page)).toHaveText("Payment");
  await page.goForward();
  await expect(stepHeading(page)).toHaveText("Review and place order");

  // Each Review row goes straight to its step.
  await page.getByRole("button", { name: /^Edit Contact/ }).click();
  await expect(stepHeading(page)).toHaveText("Contact information");
  await page.goBack();
  await page.getByRole("button", { name: /^Edit Delivery/ }).click();
  await expect(stepHeading(page)).toHaveText("Delivery address");
  await expect(page.getByRole("combobox", { name: "ZIP code" })).toHaveValue("62701");

  // A reload keeps the step and the details (card details are never stored).
  await next(page).click();
  await page.reload();
  await expect(stepHeading(page)).toHaveText("Payment");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Street address")).toHaveValue("123 Main St");

  // Back from Contact returns to the cart.
  await page.getByRole("button", { name: "Back" }).click();
  await expect(stepHeading(page)).toHaveText("Contact information");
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
  await fillContact(page);
  await next(page).click();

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

test("email sign-up above the footer checks the address; checkout offers are optional and unticked", async ({ page }) => {
  await page.goto("/");
  const band = page.getByRole("region", { name: "Get deals by email" });
  await expect(band).toBeVisible();
  await band.getByLabel("Your email address").fill("not-an-email");
  await band.getByRole("button", { name: "Sign up" }).click();
  await expect(band.getByText("Enter an email address")).toBeVisible();
  await band.getByLabel("Your email address").fill("jane@example.com");
  await band.getByRole("button", { name: "Sign up" }).click();
  await expect(band.getByRole("status")).toContainText("signed up");

  await addToCart(page);
  await page.goto("/checkout");
  await expect(page.getByRole("region", { name: "Get deals by email" })).toHaveCount(0);
  await expect(page.getByTestId("email-offers")).not.toBeChecked();
});

test("US admin: dashboard and orders show US places and Eastern Time, no Ghana or Accra", async ({ page }) => {
  for (const path of ["/admin", "/admin/orders", "/admin/reports", "/admin/inventory"]) {
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/Accra|Ghana|GH₵|cedi/);
  }
  await page.goto("/admin/reports");
  await expect(page.getByText("US Eastern business days")).toBeVisible();
});
