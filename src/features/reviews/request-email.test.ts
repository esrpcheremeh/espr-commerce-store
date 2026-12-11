import { describe, expect, it } from "vitest";
import { buildReviewRequestEmail, firstName, reviewLink } from "./request-email";
import { unsubscribeToken, verifyUnsubscribeToken } from "./unsubscribe-token";

const base = {
  storeName: "Hug Choice",
  siteUrl: "https://example.com/",
  fullName: "Ama Mensah",
  orderNumber: "HC-1001",
  items: [{ name: "ESPR Soundbar", slug: "espr-soundbar" }],
  unsubscribeUrl: "https://example.com/unsubscribe/reviews?t=abc",
  mailingAddress: "PO Box 1, New York, NY 10001",
  contactEmail: "store@example.com",
};

describe("review request email", () => {
  it("asks about the product by name, links to its Reviews tab and greets by first name", () => {
    const e = buildReviewRequestEmail(base);
    expect(e.subject).toBe("How is your ESPR Soundbar?");
    expect(e.text).toContain("Hi Ama,");
    expect(e.text).toContain("Review ESPR Soundbar: https://example.com/products/espr-soundbar#reviews");
    expect(e.html).toContain('href="https://example.com/products/espr-soundbar#reviews"');
  });

  it("asks for an honest review with no incentive, and has the unsubscribe link and mailing address", () => {
    const e = buildReviewRequestEmail(base);
    expect(e.text).toContain("Good or bad, an honest review");
    expect(e.text).not.toMatch(/discount|coupon|reward|free|5[- ]star/i);
    for (const body of [e.text, e.html]) {
      expect(body).toContain("https://example.com/unsubscribe/reviews?t=abc");
      expect(body).toContain("PO Box 1, New York, NY 10001");
    }
  });

  it("handles several products, no name, and escapes HTML", () => {
    const e = buildReviewRequestEmail({ ...base, fullName: null, items: [{ name: "Cable <2m>", slug: "cable" }, { name: "TV", slug: "tv" }] });
    expect(e.subject).toBe("How are your Hug Choice products?");
    expect(e.text).toContain("Hello,");
    expect(e.html).toContain("Cable &lt;2m&gt;");
    expect(e.html).not.toContain("Cable <2m>");
  });

  it("helpers", () => {
    expect(firstName("  kofi  boateng ")).toBe("kofi");
    expect(firstName("")).toBeNull();
    expect(reviewLink("https://x.com", "a b")).toBe("https://x.com/products/a%20b#reviews");
  });
});

describe("unsubscribe token", () => {
  const id = "00000000-0000-0000-0000-0000000000e1";
  it("verifies only for the same user and secret", () => {
    const t = unsubscribeToken(id, "s3cret");
    expect(verifyUnsubscribeToken(t, "s3cret")).toBe(id);
    expect(verifyUnsubscribeToken(t, "other")).toBeNull();
    expect(verifyUnsubscribeToken(t.replace("e1.", "e2."), "s3cret")).toBeNull();
    expect(verifyUnsubscribeToken(`${t}x`, "s3cret")).toBeNull();
    expect(verifyUnsubscribeToken("nonsense", "s3cret")).toBeNull();
    expect(verifyUnsubscribeToken(t, undefined)).toBeNull();
  });
});
