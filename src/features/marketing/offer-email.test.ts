import { describe, expect, it } from "vitest";
import { buildCheckoutReminderEmail, buildOfferEmail, offerProblem, storeLink } from "./offer-email";

const base = { storeName: "Hug Choice", siteUrl: "https://shop.example", name: "Jane Doe", unsubscribeUrl: "https://shop.example/unsubscribe/offers?t=abc", mailingAddress: "1 Main St, New York, NY 10001", contactEmail: "help@shop.example" };

describe("marketing emails", () => {
  it("offer: owner's words, escaped, with unsubscribe link and mailing address", () => {
    const e = buildOfferEmail({ ...base, subject: "Weekend deal", message: "TVs <b>on sale</b>.\n\nWhile stock lasts.", buttonPath: "/deals" });
    expect(e.subject).toBe("Weekend deal");
    expect(e.html).toContain("TVs &lt;b&gt;on sale&lt;/b&gt;.");
    expect(e.html).not.toContain("<b>on sale</b>");
    expect(e.text).toContain("Hi Jane,");
    for (const out of [e.text, e.html]) {
      expect(out).toContain(base.unsubscribeUrl.replace(/&/g, out === e.html ? "&amp;" : "&"));
      expect(out).toContain(base.mailingAddress);
    }
    expect(e.text).toContain("Shop now: https://shop.example/deals");
  });

  it("reminder lists the cart and links to it", () => {
    const e = buildCheckoutReminderEmail({ ...base, name: null, cart: [{ name: "55\" Smart TV", quantity: 1 }, { name: "HDMI Cable", quantity: 2 }] });
    expect(e.text).toContain('You left 55" Smart TV and 2 × HDMI Cable in your cart');
    expect(e.text).toContain("Hello,");
    expect(e.text).toContain("Return to your cart: https://shop.example/cart");
  });

  it("only links to pages on the store", () => {
    expect(storeLink("https://shop.example/", "/products/tv")).toBe("https://shop.example/products/tv");
    expect(storeLink("https://shop.example", "https://evil.example")).toBe("https://shop.example/deals");
    expect(storeLink("https://shop.example", "//evil.example")).toBe("https://shop.example/deals");
  });

  it("checks subject and message", () => {
    expect(offerProblem("", "A long enough message")).toMatch(/subject/);
    expect(offerProblem("Deal", "short")).toMatch(/message/);
    expect(offerProblem("Deal", "A long enough message")).toBeNull();
  });
});
