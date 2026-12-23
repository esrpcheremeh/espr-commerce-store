import { expect, test } from "@playwright/test";
import { MARKET } from "../../src/config/market";

test("admin preview is clearly labelled and read-only", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText("Preview.", { exact: true })).toBeVisible();
  await expect(page.getByText(/sample|dummy|demo/i)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /^Good (morning|afternoon|evening)/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /Net collections per day/ })).toBeVisible();
  await page.goto("/admin/products/new");
  await page.getByLabel("Product name").fill("Test Kettle 1.7 L");
  await expect(page.getByText("/test-kettle-1-7-l")).toBeVisible();
  await page.getByRole("button", { name: /More settings/ }).click();
  await expect(page.getByRole("textbox", { name: "Web address" })).toHaveValue("test-kettle-1-7-l");
  await page.getByTestId("editor-next").click();
  await expect(page.getByText("Choose a category")).toBeVisible();
});

test("product editor: two steps, folded sections, checks on review and a live preview", async ({ page }) => {
  await page.goto("/admin/products/fx-prod-1/edit");
  const steps = page.getByRole("navigation", { name: "Product editor steps" });
  await expect(steps.getByText("Review & publish")).toBeVisible();
  await expect(page.getByLabel("Product name")).not.toHaveValue("");
  await expect(page.getByRole("tab", { name: "Upload Images" })).toBeVisible();
  await page.getByRole("button", { name: "Add feature" }).click();
  await page.getByLabel("New key feature").fill("Braided 6 ft cable");
  await page.getByLabel("New key feature").press("Enter");
  await expect(page.getByRole("list", { name: "Key features" })).toContainText("Braided 6 ft cable");
  // The live preview sits beside the form on wide screens only.
  if ((page.viewportSize()?.width ?? 0) >= 1280) {
    await page.getByLabel("Product name").fill("Wireless Headphones Pro");
    await expect(page.getByRole("complementary", { name: "Live Preview" }).getByText("Wireless Headphones Pro")).toBeVisible();
  }
  await expect(page.getByText("SKU (auto)")).toBeVisible();
  await expect(page.getByText("Web address (auto)")).toBeVisible();
  const price = page.getByLabel(/^Price/);
  await price.fill("12.345");
  await page.getByTestId("editor-next").click();
  await expect(page.getByText(`Enter a price in ${MARKET.currencyName}`)).toBeVisible();
  await price.fill("12.50");
  await page.getByRole("button", { name: /More settings/ }).click();
  await page.getByLabel(/^Weight/).fill("abc1.2.3");
  await page.getByLabel("Length", { exact: true }).fill("12");
  await page.getByTestId("editor-next").click();
  await expect(page.getByText("Enter all three package sizes").first()).toBeVisible();
  await page.getByLabel("Width", { exact: true }).fill("8");
  await page.getByLabel("Height", { exact: true }).fill("4");
  await page.getByLabel(/^Weight/).fill("2.5");
  await page.getByRole("button", { name: /Options & specifications/ }).click();
  await page.getByRole("button", { name: "Add specification" }).click();
  await page.getByLabel("Specification 1 name").fill("Length");
  await page.getByLabel("Specification 1 value").fill("6 ft");
  await page.getByTestId("editor-next").click();
  await expect(page.getByRole("heading", { name: "Product card" })).toBeVisible();
  await expect(page.getByText("Key features")).toBeVisible();
  await expect(page.getByText("Shipping weight", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Move to draft" })).toBeDisabled();
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByLabel(/^Weight/)).toHaveValue("2.5");
});

test("add product: a pasted link shows its images at once and suggests the details; no extra buttons or checkboxes", async ({ page }) => {
  await page.goto("/admin/products/new");
  await expect(page.getByRole("button", { name: /Import product|Add picture/i })).toHaveCount(0);
  await expect(page.getByText(/right to use/i)).toHaveCount(0);
  await page.getByLabel("Image or product page URL").fill("https://import.example/travel-mug");
  const gallery = page.getByRole("list", { name: "Product images" });
  await expect(gallery.getByRole("listitem").filter({ has: page.getByRole("img") })).toHaveCount(2);
  await expect(page.getByText("Image added")).toBeVisible();
  await expect(page.getByLabel("Product name")).toHaveValue("Insulated Travel Mug 16 oz");
  await expect(page.getByLabel("Description", { exact: true })).toHaveValue(/Keeps drinks hot for 6 hours\.\n- Leak-proof lid/);
  await page.getByRole("button", { name: "Options & specifications", exact: true }).click(); // price and stock are per option
  for (const f of await page.getByLabel(/^Price/).all()) await expect(f).toHaveValue(""); // prices are never taken from another site
  await expect(page.getByLabel("Specification 1 value")).toHaveValue("TM-16");
  // Main image, order and remove.
  const second = await gallery.getByRole("img").nth(1).getAttribute("src");
  await page.getByRole("button", { name: "Make image 2 the main image" }).click();
  await expect(gallery.getByRole("img").first()).toHaveAttribute("src", second!);
  await page.getByRole("button", { name: "Remove image 2" }).click();
  await expect(gallery.getByRole("img")).toHaveCount(1);
  // Stock on hand is entered by the admin.
  await page.getByTestId("editor-next").click();
  await expect(page.getByText("Enter the stock you have (0 if none).").first()).toBeVisible();
  // Several links pasted together each become an image.
  await page.getByLabel("Image or product page URL").fill("https://images.example/a.jpg https://images.example/b.jpg");
  await expect(gallery.getByRole("img")).toHaveCount(3);
  await expect(page.getByRole("alert").filter({ hasText: "Sign in with an admin account to save images." })).toBeVisible();
  await page.getByRole("tab", { name: "Media Library" }).click();
  await expect(page.getByRole("list", { name: "Pictures in your store" }).getByRole("button")).toHaveCount(4);
  await page.getByPlaceholder("Search by product").fill("backpack");
  await expect(page.getByRole("list", { name: "Pictures in your store" }).getByRole("button")).toHaveCount(1);
});

test("the description toolbar formats text with light marks", async ({ page }) => {
  await page.goto("/admin/products/new");
  const box = page.getByLabel("Description", { exact: true });
  await box.fill("Great sound");
  await box.selectText();
  await page.getByRole("toolbar", { name: "Formatting" }).getByRole("button", { name: "Bold" }).click();
  await expect(box).toHaveValue("**Great sound**");
  await page.getByRole("toolbar", { name: "Formatting" }).getByRole("button", { name: "Bulleted list" }).click();
  await expect(box).toHaveValue("- **Great sound**");
});

test("all products: price and stock change from the list for products without options", async ({ page }) => {
  await page.goto("/admin/products");
  const list = page.getByRole("list", { name: "Products" });
  await expect(list.getByRole("listitem").first()).toBeVisible();
  await list.getByRole("button", { name: /^Price of .*Change$/ }).first().click();
  const input = list.getByRole("textbox", { name: /^Price of / });
  await expect(input).toBeFocused();
  await input.press("Escape");
  await expect(input).toHaveCount(0);
  await list.getByRole("button", { name: /^Stock of .*Change$/ }).first().click();
  await list.getByRole("textbox", { name: /^Stock of / }).fill("12a");
  await expect(list.getByRole("textbox", { name: /^Stock of / })).toHaveValue("12");
  await list.getByRole("button", { name: "Save" }).click();
  // Preview cannot change anything; a signed-in admin's count is recorded as an inventory movement.
  await expect(list.getByRole("alert")).toHaveText(/Sign in with an admin account/);
  // Products with options open the editor instead.
  await expect(list.getByRole("link", { name: /^from / }).first()).toHaveAttribute("href", /\/admin\/products\/.+\/edit/);
});

test("inventory: lowest stock first, counts recorded in place, no stale notices", async ({ page }) => {
  await page.goto("/admin/inventory");
  await expect(page.getByText(/read-only|switched on after/i)).toHaveCount(0);
  const list = page.getByRole("list", { name: "Stock levels" });
  await list.getByRole("button", { name: /^Stock of .*Change$/ }).first().click();
  await list.getByRole("textbox", { name: /^Stock of / }).fill("7");
  await list.getByRole("textbox", { name: /^Stock of / }).press("Enter");
  await expect(list.getByRole("alert")).toHaveText(/Sign in with an admin account/);
  await page.goto("/admin/categories");
  await expect(page.getByText(/read-only/i)).toHaveCount(0);
});

test("orders can be filtered and opened", async ({ page }) => {
  await page.goto("/admin/orders?status=delivered");
  await expect(page.getByRole("navigation", { name: "Filter orders by status" }).getByRole("link", { name: "Delivered" })).toHaveAttribute("aria-current", "page");
  await page.locator("a[href^='/admin/orders/0000']").filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: /Order #/ })).toBeVisible();
  await expect(page.getByText("Payments", { exact: true })).toBeVisible();
  await expect(page.getByText("read-only", { exact: false })).toHaveCount(0);
});

test("mobile admin uses bottom navigation with a More drawer", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("/admin");
  const nav = page.getByRole("navigation", { name: "Admin sections" }).last();
  await expect(nav.getByRole("link", { name: "Orders" })).toBeVisible();
  await nav.getByRole("button", { name: "More" }).click();
  const drawer = page.getByRole("dialog", { name: "More" });
  await expect(drawer.getByText("Additional tools")).toBeVisible();
  await drawer.getByRole("link", { name: "Inventory" }).click();
  await expect(page).toHaveURL(/\/admin\/inventory$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("desktop sidebar collapses and keeps logout reachable", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop only");
  await page.goto("/admin/reports?range=7");
  await expect(page.getByRole("button", { name: "Date range: last 7 days" })).toBeVisible();
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Analytics" })).toHaveAttribute("aria-current", "page");
});

test("dashboard: seven main modules, date filter, figures that open their records", async ({ page, isMobile }) => {
  await page.goto("/admin");
  if (!isMobile) {
    const nav = page.getByRole("navigation", { name: "Admin sections" }).first();
    for (const label of ["Dashboard", "Orders", "Customers", "Marketing", "Analytics", "Settings"]) await expect(nav.getByRole("link", { name: new RegExp(`^${label}`) })).toBeVisible();
    // Products opens to its own pages (approved mockup).
    const products = nav.getByRole("button", { name: "Products" });
    await expect(products).toHaveAttribute("aria-expanded", "true");
    const menu = nav.getByRole("group", { name: "Products" });
    for (const label of ["All Products", "Add Product", "Categories", "Reviews"]) await expect(menu.getByRole("link", { name: label })).toBeVisible();
    await products.click();
    await expect(menu).toHaveCount(0);
    await products.click();
    await expect(nav.getByRole("group", { name: "Additional tools" }).getByRole("link", { name: "Inventory" })).toBeVisible();
  }
  await expect(page.getByRole("link", { name: /Net collections/ }).first()).toHaveAttribute("href", "/admin/reports");
  await page.getByRole("button", { name: "Date range: last 14 days" }).click();
  await page.getByRole("menuitem", { name: "Last 30 days" }).click();
  await expect(page).toHaveURL(/range=30/);
  await expect(page.getByRole("button", { name: "Date range: last 30 days" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Net collections per day, last 30 days" })).toBeVisible();
  await page.getByRole("tab", { name: "Paid orders" }).click();
  await expect(page.getByRole("img", { name: "Paid orders per day, last 30 days" })).toBeVisible();
});

test("dashboard fits one desktop screen without scrolling (constitution: compact admin)", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones scroll naturally");
  for (const size of [{ width: 1440, height: 900 }, { width: 1366, height: 768 }]) {
    await page.setViewportSize(size);
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Best sellers" })).toBeVisible();
    // The preview-only notice above the workspace is not part of the production layout.
    const overflow = await page.evaluate(() => {
      const main = document.querySelector("main")!;
      let shell: HTMLElement | null = main;
      while (shell && !shell.classList.contains("min-h-dvh")) shell = shell.parentElement;
      const notice = shell && shell.firstElementChild !== main.closest(".flex") ? (shell.firstElementChild as HTMLElement).getBoundingClientRect().height : 0;
      const last = main.firstElementChild!.lastElementChild!.getBoundingClientRect().bottom;
      return last - notice - window.innerHeight;
    });
    expect(overflow, `dashboard overflows ${size.width}x${size.height}`).toBeLessThanOrEqual(0);
  }
});

test("the product editor takes an optional, admin-only cost", async ({ page }) => {
  await page.goto("/admin/products");
  await page.locator('a[href^="/admin/products/"][href$="/edit"]').first().click();
  await expect(page).toHaveURL(/\/admin\/products\/[^/]+\/edit/);
  await page.getByRole("button", { name: /More settings/ }).click();
  await expect(page.getByLabel(/^Cost/).first()).toBeVisible();
});

test("quick search (Ctrl+K) and the alerts bell open their records", async ({ page }) => {
  await page.goto("/admin");
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox", { name: "Search" });
  await expect(box).toBeFocused();
  await box.fill("invent");
  await expect(page.getByRole("option", { name: /Inventory/ })).toBeVisible();
  await box.press("Enter");
  await expect(page).toHaveURL(/\/admin\/inventory/);
  await page.getByRole("button", { name: /^Alerts:/ }).click();
  await expect(page.getByText("Needs attention", { exact: true })).toBeVisible();
  await page.getByRole("menuitem", { name: /waiting to ship/ }).click();
  await expect(page).toHaveURL(/status=confirmed/);
});

test("analytics: tabs keep the period and open their records", async ({ page }) => {
  await page.goto("/admin/reports?range=30");
  const tabs = page.getByRole("navigation", { name: "Analytics sections" });
  await expect(tabs.getByRole("link", { name: "Sales" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Sales by state" })).toBeVisible();
  for (const [tab, heading] of [["Products", "Slow movers"], ["Customers", "Top customers"], ["Fulfilment", "Where paid orders are now"]] as const) {
    await tabs.getByRole("link", { name: tab }).click();
    await expect(page).toHaveURL(new RegExp(`tab=${tab.toLowerCase()}.*range=30|range=30.*tab=${tab.toLowerCase()}`));
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
  await tabs.getByRole("link", { name: "Marketing" }).click();
  await expect(page.getByText("Abandoned checkouts")).toBeVisible();
});

test("review request emails: off until set up, previewable, and protected", async ({ page, request }) => {
  await page.goto("/admin/reviews");
  const panel = page.getByRole("region", { name: "Review request emails" });
  await expect(panel.getByText("Off until set up")).toBeVisible();
  await expect(panel.getByText("Gmail app password (GMAIL_APP_PASSWORD)")).toBeVisible();
  await panel.getByText("Preview the email").click();
  await expect(panel.getByTitle("Review request email preview")).toBeVisible();
  // Only Vercel Cron (with CRON_SECRET) can start the job; a bad unsubscribe link changes nothing.
  expect((await request.get("/api/cron/review-requests")).status()).toBe(401);
  expect((await request.get("/api/cron/review-requests", { headers: { authorization: "Bearer guess" } })).status()).toBe(401);
  expect((await request.post("/api/email/unsubscribe?t=00000000-0000-0000-0000-000000000001.forged")).status()).toBe(400);
  await page.goto("/unsubscribe?t=00000000-0000-0000-0000-000000000001.forged");
  await expect(page.getByRole("heading", { name: "This link isn't valid" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Unsubscribe" })).toHaveCount(0);
});

test("team workspace: tabs, search, pages, panels and menus without page growth", async ({ page }) => {
  await page.goto("/admin/team");
  await expect(page.getByRole("heading", { name: "Team" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Members (12)" })).toHaveAttribute("aria-selected", "true");
  const members = page.getByRole("list", { name: "Members" }).getByRole("listitem");
  await expect(members).toHaveCount(10);
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(members).toHaveCount(2);
  await expect(page).toHaveURL(/page=2/);

  await page.getByRole("searchbox", { name: "Search members" }).fill("member.c@");
  await expect(members).toHaveCount(1);
  await expect(page).toHaveURL(/q=member\.c/);
  await page.reload();
  await expect(members).toHaveCount(1);
  await page.getByRole("searchbox", { name: "Search members" }).fill("");

  // The Ellipsis menu offers actions on demand.
  await page.getByRole("button", { name: "More actions for member.c@example.com" }).click();
  await expect(page.getByRole("menuitem", { name: "Make super admin" })).toBeVisible();
  await page.keyboard.press("Escape");

  // Invite member opens a panel; browser Back closes it.
  await page.getByRole("button", { name: "Invite member" }).click();
  const invite = page.getByRole("dialog", { name: "Invite member" });
  await expect(invite).toBeVisible();
  await expect(page).toHaveURL(/panel=invite/);
  await invite.getByRole("button", { name: "Send invite" }).isDisabled();
  await invite.getByLabel("Email").fill("not-an-email");
  await invite.getByRole("button", { name: "Send invite" }).click();
  await expect(invite.getByRole("alert")).toContainText("valid email");
  await invite.getByLabel("Email").fill("member.c@example.com");
  await expect(invite.getByText("Already on the team as Admin.")).toBeVisible();
  await expect(invite.getByRole("button", { name: "Change role" })).toBeDisabled();
  await page.goBack();
  await expect(invite).toBeHidden();

  // Preview never changes anything, and says so in a short notification.
  await page.getByRole("button", { name: "Invite member" }).click();
  await invite.getByLabel("Email").fill("someone@example.com");
  await invite.getByText("Super admin", { exact: true }).click();
  await invite.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Only super admins can change the team." })).toBeVisible();
  await page.keyboard.press("Escape");

  // Member panel: role, confirmed removal, history.
  await page.getByRole("button", { name: "Team member C member.c@example.com" }).click();
  const member = page.getByRole("dialog", { name: "Team member" });
  await expect(member.getByRole("button", { name: "Save role" })).toBeDisabled();
  await member.getByRole("button", { name: "Remove access" }).click();
  await expect(member.getByText(/They can still shop/)).toBeVisible();
  await expect(member.getByRole("heading", { name: "History" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(member).toBeHidden();

  // Invitations tab with its own menu.
  await page.getByRole("tab", { name: "Invitations (1)" }).click();
  await expect(page).toHaveURL(/tab=invitations/);
  await page.getByRole("button", { name: "More actions for the invite to new.person@example.com" }).click();
  for (const name of ["Resend invite", "Copy new link", "Withdraw"]) await expect(page.getByRole("menuitem", { name })).toBeVisible();
  await page.keyboard.press("Escape");

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
