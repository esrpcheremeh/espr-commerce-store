import { describe, expect, it } from "vitest";
import { extractProduct } from "./extract";
import { checkImportUrl, isPublicAddress } from "./network";
import { robotsAllows } from "./robots";
import { suggestCategory } from "./suggest-category";

const PAGE = `<html><head><title>Fallback title</title>
<meta property="og:site_name" content="Maker &amp; Co">
<meta property="og:image" content="/img/og.jpg">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[
 {"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","name":"Home"},{"@type":"ListItem","name":"TVs"}]},
 {"@type":"ProductGroup","name":"Acme 4K TV","brand":{"@type":"Brand","name":"Acme"},"description":"<p>Great picture.</p><ul><li>4K HDR</li><li>Wi-Fi</li></ul>",
  "image":["https://cdn.maker.example/tv.jpg",{"@type":"ImageObject","url":"https://cdn.maker.example/tv2.png"}],
  "model":"AX-55","weight":{"@type":"QuantitativeValue","value":32.4,"unitCode":"LBR"},
  "additionalProperty":[{"@type":"PropertyValue","name":"Refresh rate","value":"120 Hz"}],
  "variesBy":["https://schema.org/size"],
  "hasVariant":[{"@type":"Product","sku":"AX-55","size":"55 in","offers":{"@type":"Offer","price":"499.00","priceCurrency":"USD","availability":"InStock"}},
                {"@type":"Product","sku":"AX-65","size":"65 in","offers":{"@type":"Offer","price":699,"priceCurrency":"USD"}}]}
]}</script></head><body><img src="/logo.png" class="logo"></body></html>`;

describe("extractProduct", () => {
  const p = extractProduct(PAGE, "https://www.maker.example/tv");
  it("reads schema.org product data", () => {
    expect(p.name).toBe("Acme 4K TV");
    expect(p.brand).toBe("Acme");
    expect(p.siteName).toBe("Maker & Co");
    expect(p.description).toBe("Great picture.\n- 4K HDR\n- Wi-Fi");
    expect(p.images).toEqual(["https://cdn.maker.example/tv.jpg", "https://cdn.maker.example/tv2.png", "https://www.maker.example/img/og.jpg"]);
  });
  it("keeps only published facts as specifications", () => {
    expect(p.specifications).toEqual([{ name: "Model", value: "AX-55" }, { name: "Item weight", value: "32.4 lb" }, { name: "Refresh rate", value: "120 Hz" }]);
  });
  it("reads options with their prices and never stock", () => {
    expect(p.variants).toEqual([
      { name: "55 in", sku: "AX-55", price: { amount: "499.00", currency: "USD" }, attributes: { Size: "55 in" } },
      { name: "65 in", sku: "AX-65", price: { amount: "699.00", currency: "USD" }, attributes: { Size: "65 in" } },
    ]);
    expect(p.categoryHints).toContain("TVs");
  });
  it("falls back to Open Graph and page images without guessing", () => {
    const q = extractProduct(`<title>Lamp | Shop</title><meta name="description" content="A lamp."><img src="https://x.example/a.webp" width="800"><img src="https://x.example/pixel.gif">`, "https://x.example/p");
    expect(q).toMatchObject({ name: "Lamp | Shop", description: "A lamp.", images: ["https://x.example/a.webp"], variants: [], specifications: [] });
    expect(q.price).toBeUndefined();
  });
});

describe("import network rules", () => {
  it("refuses private, loopback and metadata addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) expect(isPublicAddress(ip)).toBe(false);
    for (const ip of ["93.184.216.34", "2606:4700::1111"]) expect(isPublicAddress(ip)).toBe(true);
  });
  it("accepts only plain web links", () => {
    expect(checkImportUrl("https://shop.example/p?id=1#x")?.href).toBe("https://shop.example/p?id=1");
    for (const bad of ["ftp://x.example", "https://user:pw@x.example", "http://localhost/a", "http://127.0.0.1/", "https://x.example:8080/", "javascript:alert(1)", "http://[::1]/"]) expect(checkImportUrl(bad)).toBeNull();
  });
});

describe("robotsAllows", () => {
  const txt = "User-agent: *\nDisallow: /dp/\nAllow: /dp/public$\n\nUser-agent: OtherBot\nDisallow: /";
  it("follows the longest matching rule for our agent", () => {
    expect(robotsAllows(txt, "/dp/B0123")).toBe(false);
    expect(robotsAllows(txt, "/dp/public")).toBe(true);
    expect(robotsAllows(txt, "/products/tv")).toBe(true);
    expect(robotsAllows("User-agent: ESPRStoreImporter\nDisallow: /\nUser-agent: *\nAllow: /", "/a")).toBe(false);
    expect(robotsAllows("User-agent: *\nDisallow:", "/a")).toBe(true);
    expect(robotsAllows("User-agent: *\nDisallow: /*.json$", "/a/b.json")).toBe(false);
  });
});

describe("suggestCategory", () => {
  const cats = [{ id: "1", name: "Televisions", slug: "televisions" }, { id: "2", name: "Kitchen Appliances", slug: "kitchen" }, { id: "3", name: "TVs & Home Theater", slug: "tvs" }];
  it("matches the page's category words", () => {
    expect(suggestCategory(cats, ["Home", "TVs"], "Acme 4K TV")?.id).toBe("3");
    expect(suggestCategory(cats, ["Garden"], "Hose")).toBeNull();
  });
});
