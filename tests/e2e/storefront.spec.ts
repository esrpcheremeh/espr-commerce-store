import { expect, test } from "@playwright/test";
import { BRAND } from "../../src/config/brand";
import { MARKET } from "../../src/config/market";

// Ghana journeys (place search, Mobile Money, cedis). The US market has its own spec.
test.skip(MARKET.id !== "gh", "Ghana market journeys");

test("home shows category shortcuts and category sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Quality");
  await expect(page.getByText(/\bdemo\b|sample/i)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Shop by Category" })).toBeVisible();
  for (const name of ["Electronics", "Home & Living", "Fashion", "Beauty", "Groceries"]) {
    const section = page.getByRole("region", { name });
    await expect(section.locator("article")).toHaveCount(4);
    await expect(section.getByRole("link", { name: `View all ${name}` })).toBeVisible();
  }
  await expect(page.locator("main a[href^='/products/']").filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText(/GHS\s\d/).filter({ visible: true }).first()).toBeVisible();
});

test("smart search suggests products and opens the product page", async ({ page }) => {
  await page.goto("/");
  const box = page.getByRole("combobox", { name: "Search products" }).filter({ visible: true }).first();
  await box.fill("rice");
  const option = page.getByRole("option", { name: /Jasmine Rice/ });
  await expect(option).toBeVisible();
  await option.click();
  await expect(page).toHaveURL(/\/products\/jasmine-rice-5kg$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Jasmine Rice 5 kg");
});

test("search suggests from the first letter and tolerates typos and plurals", async ({ page }) => {
  await page.goto("/");
  const box = page.getByRole("combobox", { name: "Search products" }).filter({ visible: true }).first();
  await box.pressSequentially("j");
  await expect(page.getByRole("option", { name: /Jasmine Rice/ })).toBeVisible();
  await box.fill("ryce");
  await expect(page.getByRole("option", { name: /Jasmine Rice/ })).toBeVisible();
  await expect(page.getByRole("option", { name: /See all \d+ results? for “ryce”/ })).toBeVisible();
  await page.goto("/products?q=serums");
  await expect(page.getByText("1 product")).toBeVisible();
});

test("search results page, filters and empty state", async ({ page }) => {
  await page.goto("/products?q=serum");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("serum");
  await expect(page.getByText("1 product")).toBeVisible();
  await page.goto("/products?q=zzzz-nothing");
  await expect(page.getByText("No products match your search")).toBeVisible();
  await page.goto("/products?category=home-living&stock=in&sort=price-asc");
  await expect(page.locator("main li a[href^='/products/']").first()).toHaveAttribute("href", "/products/bedside-table-lamp");
});

test("product listing: filter sidebar with counts, sort, grid and list views", async ({ page, isMobile }) => {
  await page.goto("/products");
  if (isMobile) {
    // Phones: the sidebar opens as a drawer from the Filters button.
    await page.getByRole("button", { name: "Filters" }).click();
    const drawer = page.getByRole("dialog", { name: "Filters" });
    await drawer.getByRole("link", { name: /^Electronics/ }).click();
    await expect(page).toHaveURL(/category=electronics/);
    await page.getByRole("button", { name: /^Show \d+ products?$/ }).click();
  } else {
    const sidebar = page.getByRole("complementary", { name: "Filters" });
    await sidebar.getByRole("link", { name: /^Electronics/ }).click();
    await expect(page).toHaveURL(/category=electronics/);
    await sidebar.getByRole("checkbox", { name: /On sale/ }).check();
    await expect(page).toHaveURL(/deals=1/);
    await expect(page.getByRole("list", { name: "Active filters" }).getByRole("button", { name: "Remove filter On sale" })).toBeVisible();
  }
  await page.getByRole("combobox", { name: "Sort by" }).selectOption("price-asc");
  await expect(page).toHaveURL(/sort=price-asc/);
  await expect(page.getByText(/^Showing 1–\d+ of \d+ products?$/)).toBeVisible();
  // Grid by default; the list view shows the same products in rows, and the choice is in the URL.
  const view = page.getByRole("group", { name: "View" });
  await expect(view.getByRole("button", { name: "Grid view" })).toHaveAttribute("aria-pressed", "true");
  const cards = await page.getByRole("list", { name: "Products" }).getByRole("article").count();
  await view.getByRole("button", { name: "List view" }).click();
  await expect(page).toHaveURL(/view=list/);
  await expect(view.getByRole("button", { name: "List view" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("list", { name: "Products" }).getByRole("article")).toHaveCount(cards);
  // A price range from the sidebar narrows the results and shows as a removable filter.
  if (!isMobile) {
    const sidebar = page.getByRole("complementary", { name: "Filters" });
    await sidebar.getByRole("textbox", { name: "Maximum price" }).fill("1");
    await sidebar.getByRole("button", { name: "Apply price" }).click();
    await expect(page.getByText("No products match your search")).toBeVisible();
    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page).not.toHaveURL(/max=|deals=|category=/);
  }
});

test("add to cart, change quantity, totals revalidated, checkout locked", async ({ page }) => {
  await page.goto("/products/smart-watch-fitness-calls");
  await page.locator("label").filter({ hasText: "Metal strap" }).click();
  await expect(page.getByRole("radio", { name: /Metal strap/ })).toBeChecked();
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();
  await page.getByRole("link", { name: "View cart" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByText("Smart Watch (Fitness & Calls)")).toBeVisible();
  await expect(page.getByRole("complementary").getByText(/1,440\.00/).first()).toBeVisible();
  await page.getByRole("button", { name: "Increase quantity" }).click();
  await expect(page.getByRole("complementary").getByText(/2,160\.00/).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Checkout" })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Smart Watch (Fitness & Calls)")).toBeVisible(); // persisted across refresh
  await page.getByRole("button", { name: /Remove Smart Watch/ }).click();
  await expect(page.getByText("Your cart is empty")).toBeVisible();
});

test("out-of-stock options cannot be added", async ({ page }) => {
  await page.goto("/products/cotton-bedsheet-set-double");
  await expect(page.getByRole("button", { name: "Out of stock" })).toBeDisabled();
});

test("account pages require sign-in", async ({ page }) => {
  await page.goto("/account/orders");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Forders/);
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
  // Show / hide password.
  const pw = page.getByLabel("Password", { exact: true });
  await pw.fill("secret123");
  await expect(pw).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(pw).toHaveAttribute("type", "text");
  // Forgot password.
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("Please enter a valid email address")).toBeVisible();
  // Create account.
  await page.goto("/login?next=%2Faccount%2Forders");
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page).toHaveURL(/\/signup\?next=%2Faccount%2Forders$/);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Please enter your full name")).toBeVisible();
  await expect(page.getByText("Please enter a valid email address")).toBeVisible();
});

test("unknown pages show a helpful not-found page and are not indexed", async ({ page }) => {
  // Streamed pages (with a loading state) keep HTTP 200 and mark not-found pages noindex.
  await page.goto("/products/does-not-exist");
  await expect(page.getByText("Page not found")).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  const res = await page.goto("/definitely-not-a-page");
  expect(res?.status()).toBe(404);
});

test("catalogue API validates input", async ({ request }) => {
  expect((await request.post("/api/catalog/variants", { data: { ids: "x" } })).status()).toBe(400);
  const ok = await request.post("/api/catalog/variants", { data: { ids: ["fx-var-1-1"] } });
  expect((await ok.json()).variants[0].pricePesewas).toBe("45000");
});

test("product cards add to cart, save items and show real discounts", async ({ page }) => {
  await page.goto("/");
  const featured = page.getByRole("region", { name: "Electronics" });
  await featured.getByRole("button", { name: "Add Wireless Headphones (Bluetooth) to cart" }).click();
  await expect(page.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();
  // GHS 500.00 -> GHS 450.00 compare-at price: one red badge on the photo, the original struck through.
  const headphones = featured.getByRole("article").filter({ has: page.getByRole("link", { name: "Wireless Headphones (Bluetooth)" }) }).first();
  await expect(headphones.getByText("-10%")).toHaveCount(1);
  await expect(headphones.locator("s")).toHaveText(/Was\s*GHS\s500\.00/);
  // Ratings come only from customer reviews: none yet, so every card says so.
  await expect(featured.getByRole("link", { name: "No reviews yet" }).first()).toHaveAttribute("href", /\/products\/.+#reviews$/);
  const save = featured.getByRole("button", { name: "Save Smart Watch (Fitness & Calls)" });
  await save.click();
  await expect(featured.getByRole("button", { name: "Remove Smart Watch (Fitness & Calls) from saved items" })).toHaveAttribute("aria-pressed", "true");
});

test("deals, categories and help pages", async ({ page }) => {
  await page.goto("/deals");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Deals");
  await expect(page.getByText("5 products")).toBeVisible();
  await page.goto("/categories");
  await expect(page.getByRole("link", { name: /Groceries/ })).toBeVisible();
  await page.goto("/help");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("How can we help?");
});

test("phones get bottom tabs and WhatsApp chat", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout only");
  await page.goto("/");
  const tabs = page.getByRole("navigation", { name: "Shortcuts" });
  await expect(tabs.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Chat with us on WhatsApp" }).click();
  await expect(page.getByRole("link", { name: "Start chat" })).toHaveAttribute("href", /^https:\/\/wa\.me\/17178854416\?text=/);
  await tabs.getByRole("link", { name: "Deals" }).click();
  await expect(page).toHaveURL(/\/deals$/);
});

test("order to cash: choose the address at checkout, pay, follow the order to delivery", async ({ page }) => {
  await page.clock.install();
  await page.goto("/products/wireless-headphones-bluetooth");
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();
  await page.goto("/checkout");
  // Validation asks only for what is missing, starting with where to deliver.
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.getByText("Choose where we should deliver your order")).toBeVisible();
  await expect(page.getByText("Enter the name of the person receiving the order")).toBeVisible();

  const summary = page.getByTestId("deliver-to-summary");
  await page.getByRole("combobox", { name: /Search for your area/ }).fill("east le");
  await page.getByRole("option", { name: /East Legon/ }).first().click();
  await expect(summary).toContainText("East Legon, Accra, Greater Accra");
  await page.getByLabel("House number, street or landmark").fill("12 Lagos Avenue");
  await page.getByLabel("Full name").fill("Ama Mensah");
  await page.getByLabel("Phone number").fill("024 123 4567");
  await expect(page.getByText("(MTN MoMo)")).toBeVisible();
  await expect(page.getByTestId("checkout-total")).toHaveText(/469\.00/); // 450.00 + 19.00 delivery (East Legon, by distance)
  await page.getByRole("button", { name: /Pay GHS/ }).click();

  await expect(page).toHaveURL(/\/track\?order=ES\d{10}&new=1$/, { timeout: 15_000 });
  await expect(page.getByText("Thank you, Ama! Your order is confirmed.")).toBeVisible();
  await expect(page.getByTestId("tracking-headline")).toHaveText(/^Arriving /);
  await expect(page.getByTestId("order-statuses")).toContainText("Payment: Paid");
  await expect(page.getByRole("list", { name: "Order progress" })).toContainText("Ordered");
  await expect(page.getByRole("link", { name: "Cart, empty" })).toBeVisible();

  await page.clock.fastForward("07:00");
  await expect(page.getByRole("heading", { level: 2, name: "Delivered" })).toBeVisible({ timeout: 10_000 });

  await page.goto("/track");
  await expect(page.getByRole("link", { name: /Order #ES\d{10}/ })).toBeVisible();
});

test("footer: shortcuts, links, policy pages and the designer credit", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  for (const name of ["Track Order", "Get Help", "My Account", "About Us", "Shop", "Categories", "Contact"]) {
    await expect(footer.getByRole("link", { name, exact: true })).toBeVisible();
  }
  await expect(footer.getByText(`© ${new Date().getFullYear()} ${BRAND.copyrightHolder}. All rights reserved.`)).toBeVisible();
  const credit = footer.getByRole("link", { name: /Nicholas Kioko/ });
  await expect(credit).toHaveAttribute("href", /^https:\/\/wa\.me\/254727939626\?text=Hello%20Nicholas%2C/);
  await expect(credit).toHaveAttribute("target", "_blank");
  await expect(footer.getByRole("link", { name: /WhatsApp/ })).toHaveCount(1); // only the name links to WhatsApp
  for (const [name, path] of [["Privacy Policy", "/privacy"], ["Terms & Conditions", "/terms"], ["Shipping & Delivery", "/shipping"], ["Returns & Refunds", "/returns"]] as const) {
    await footer.getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.getByText("Effective date:")).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: "Contact us" }).first()).toHaveAttribute("href", "/contact");
  }
});

test("policy pages: numbered sections with a table of contents that tracks the section being read", async ({ page, isMobile }) => {
  test.skip(isMobile, "starts on the desktop layout, then resizes to a phone itself");
  await page.goto("/returns");
  const toc = page.getByRole("navigation", { name: "On this page" }).filter({ visible: true });
  const links = toc.getByRole("link");
  await expect(links.first()).toBeVisible();
  expect(await links.count()).toBeGreaterThan(3);
  const second = links.nth(1);
  const target = (await second.getAttribute("href"))!;
  await second.click();
  await expect(page).toHaveURL(new RegExp(`${target}$`));
  await expect(second).toHaveAttribute("aria-current", "location");
  // Phones: the contents list is collapsed until opened.
  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = page.getByRole("navigation", { name: "On this page" }).filter({ visible: true });
  const toggle = mobile.getByRole("button", { name: "On this page" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(mobile.getByRole("link").first()).toBeVisible();
});

test("discount pricing: product page and cart use the verified original price; no discount, no badge", async ({ page }) => {
  await page.goto("/products/wireless-headphones-bluetooth");
  const product = page.getByRole("region", { name: "Wireless Headphones (Bluetooth)" });
  await expect(product.getByText("10% off")).toHaveCount(1); // the photo badge, read as "10% off"
  await expect(product.locator("s")).toHaveText(/Was\s*GHS\s500\.00/);
  await expect(product.getByText("You save GHS 50.00 (10%)")).toBeVisible();
  await product.getByRole("button", { name: "Add to cart" }).click();
  await page.goto("/cart");
  await expect(page.getByRole("list").locator("s")).toHaveText(/Was\s*GHS\s500\.00/);
  await expect(page.getByRole("complementary").getByText("You save")).toBeVisible();
  await expect(page.getByRole("complementary")).toContainText("GHS 50.00");
  // Regular price only when there is no genuine discount.
  await page.goto("/products/smart-watch-fitness-calls");
  const watch = page.getByRole("region", { name: "Smart Watch (Fitness & Calls)" });
  await expect(watch.getByText(/% off$/)).toHaveCount(0);
  await expect(watch.locator("s")).toHaveCount(0);
  await expect(watch.getByText(/^You save/)).toHaveCount(0);
});

test("product page: tabs, honest reviews, delivery check, photo viewer, quick view, buy now", async ({ page }) => {
  await page.goto("/products/smart-watch-fitness-calls");
  // Tabs switch without reload; arrow keys move between them.
  const tabs = page.getByRole("tablist", { name: "Product information" });
  await expect(tabs.getByRole("tab", { name: "Description" })).toHaveAttribute("aria-selected", "true");
  await tabs.getByRole("tab", { name: "Description" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.getByRole("tab", { name: "Specifications" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("ESPR-004-1");
  // No invented ratings: the rating link opens the Reviews tab with an honest empty state and a way to review.
  await page.getByRole("link", { name: "No reviews yet" }).first().click();
  await expect(tabs.getByRole("tab", { name: "Reviews" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("Be the first to review this product.");
  await expect(page.getByRole("tabpanel").getByRole("link", { name: "Sign in to write a review" })).toHaveAttribute("href", "/login?next=%2Fproducts%2Fsmart-watch-fitness-calls");
  // Delivery: nothing promised until an area is chosen, then the real distance price.
  await page.getByRole("button", { name: "Check" }).click();
  await page.getByRole("combobox", { name: /Your area/ }).fill("east le");
  await page.getByRole("option", { name: /East Legon/ }).first().click();
  await expect(page.getByText("Delivery to East Legon, Accra")).toBeVisible();
  await expect(page.getByText(/Arrives in 1–2 days · GHS\s19\.00 delivery/)).toBeVisible();
  // Clean gallery: no share or full-screen controls; photos cannot be dragged or right-click saved.
  await expect(page.getByRole("button", { name: /Open full screen|^Share / })).toHaveCount(0);
  const mainPhoto = page.locator("main img").first();
  await expect(mainPhoto).toHaveAttribute("draggable", "false");
  expect(await mainPhoto.evaluate((img) => !img.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })))).toBe(true);
  // Quick view adds a similar product without leaving the page.
  await page.getByRole("button", { name: "Quick view: Wireless Headphones (Bluetooth)" }).click();
  const sheet = page.getByRole("dialog", { name: "Quick view" });
  await sheet.getByRole("button", { name: "Add to cart" }).click();
  await expect(sheet.getByRole("button", { name: "Added to cart" })).toBeVisible();
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();
  await expect(page).toHaveURL(/smart-watch-fitness-calls/);
  // Buy now adds the chosen option and goes straight to checkout.
  await page.locator("label").filter({ hasText: "Metal strap" }).click();
  await page.getByRole("button", { name: "Buy now" }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();
});

test("product page remembers recently viewed products", async ({ page }) => {
  await page.goto("/products/canvas-backpack");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("espr.recently-viewed.v1"))).toContain("canvas-backpack");
  await page.goto("/products/smart-watch-fitness-calls");
  const recent = page.getByRole("region", { name: "Recently viewed" });
  await expect(recent.getByRole("link", { name: "Canvas Backpack" })).toBeVisible();
});

test("WhatsApp deals sign-up and the optional checkout tick box", async ({ page }) => {
  await page.goto("/");
  const band = page.getByRole("region", { name: "Get deals on WhatsApp" });
  await band.getByRole("button", { name: "Join" }).click();
  await expect(band.getByText("Enter a Ghana mobile number")).toBeVisible();
  await band.getByLabel("Your WhatsApp number").fill("024 123 4567");
  await band.getByRole("button", { name: "Join" }).click();
  await expect(band.getByRole("status")).toContainText("You're in!");
  // At checkout the box is optional and unticked; the sign-up band is hidden there.
  await page.goto("/products/wireless-headphones-bluetooth");
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.goto("/checkout");
  await expect(page.getByRole("region", { name: "Get deals on WhatsApp" })).toHaveCount(0);
  const box = page.getByRole("checkbox", { name: /Send me deals and reminders on WhatsApp/ });
  await expect(box).not.toBeChecked();
  await page.getByLabel("Phone number").fill("0241234567");
  await box.check();
  await expect(box).toBeChecked();
});

test("admin WhatsApp reminders list opens WhatsApp with a ready message", async ({ page }) => {
  await page.goto("/admin/marketing");
  await expect(page.getByRole("heading", { level: 1, name: "WhatsApp reminders" })).toBeVisible();
  const send = page.getByRole("link", { name: "Send on WhatsApp" }).first();
  await expect(send).toHaveAttribute("href", new RegExp(`^https://wa\\.me/233240000001\\?text=Hello%20Ama%2C%20this%20is%20${encodeURIComponent(BRAND.name)}\\..*reply%20STOP`));
  await page.getByRole("link", { name: /Everyone who joined/ }).click();
  await expect(page).toHaveURL(/show=all/);
  await expect(page.getByText("Joined WhatsApp deals")).toBeVisible();
});

test("address suggestions: states, cities and ZIP codes from a few letters", async ({ request }) => {
  const cities = await (await request.get("/api/address/suggest?q=pitt")).json();
  expect(cities.suggestions[0]).toMatchObject({ kind: "city", city: "Pittsburgh", state: "PA" });
  const zips = await (await request.get("/api/address/suggest?q=9021")).json();
  expect(zips.suggestions.length).toBeGreaterThan(0);
  expect(zips.suggestions.every((s: { kind: string; zip: string }) => s.kind === "zip" && s.zip.startsWith("9021"))).toBe(true);
  expect((await (await request.get("/api/address/suggest?q=")).json()).suggestions).toEqual([]);
});
