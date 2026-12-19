import { describe, expect, it } from "vitest";
import { draftDescription, findDuplicates, makeSku, nextProductNumber, optionName, skuPrefix, uniqueSlug, type CatalogEntry } from "./product-codes";
import { fieldsFor } from "./category-fields";

const entry = (id: string, name: string, slug: string, skus: string[]): CatalogEntry => ({ id, name, slug, brand: "ESPR", categoryId: "c", status: "active", skus });
const catalog = [
  entry("1", "ESPR 4K UHD Smart TV", "espr-4k-uhd-smart-tv", ["ESPR-US-001-01", "ESPR-US-001-02"]),
  entry("2", "ESPR 10,000 mAh Portable Power Bank", "espr-10-000-mah-portable-power-bank", ["ESPR-US-015-01"]),
];

describe("uniqueSlug", () => {
  it("adds a number when the slug is taken", () => {
    expect(uniqueSlug("ESPR 4K UHD Smart TV", new Set(["espr-4k-uhd-smart-tv"]))).toBe("espr-4k-uhd-smart-tv-2");
    expect(uniqueSlug("ESPR 4K UHD Smart TV", new Set(["espr-4k-uhd-smart-tv", "espr-4k-uhd-smart-tv-2"]))).toBe("espr-4k-uhd-smart-tv-3");
    expect(uniqueSlug("New TV", new Set())).toBe("new-tv");
    expect(uniqueSlug("  ", new Set())).toBe("");
  });
});

describe("SKUs", () => {
  it("follows the catalogue pattern and never repeats", () => {
    const prefix = skuPrefix("ESPR", "us", "HC");
    expect(prefix).toBe("ESPR-US");
    const skus = catalog.flatMap((c) => c.skus);
    const n = nextProductNumber(prefix, skus);
    expect(n).toBe(16);
    expect(makeSku(prefix, n, 0, new Set(skus))).toBe("ESPR-US-016-01");
    expect(makeSku(prefix, 1, 0, new Set(skus))).toBe("ESPR-US-001-03");
  });
  it("uses the fallback without a brand", () => {
    expect(skuPrefix("", "us", "Hug Choice")).toBe("HUGCHOIC-US");
    expect(nextProductNumber("HUGCHOIC-US", [])).toBe(1);
  });
});

describe("findDuplicates", () => {
  it("flags the same SKU, URL, name or a near name", () => {
    expect(findDuplicates({ name: "Anything", slug: "x", skus: ["espr-us-015-01"] }, catalog)[0]?.reason).toBe("sku");
    expect(findDuplicates({ name: "Other", slug: "espr-4k-uhd-smart-tv", skus: [] }, catalog)[0]?.reason).toBe("slug");
    expect(findDuplicates({ name: "espr 4k uhd smart tv", slug: "a", skus: [] }, catalog)[0]?.reason).toBe("name");
    expect(findDuplicates({ name: "ESPR 4K UHD Smart TVs", slug: "a", skus: [] }, catalog)[0]?.reason).toBe("similar");
  });
  it("ignores the product itself and different products", () => {
    expect(findDuplicates({ id: "1", name: "ESPR 4K UHD Smart TV", slug: "espr-4k-uhd-smart-tv", skus: ["ESPR-US-001-01"] }, catalog)).toEqual([]);
    expect(findDuplicates({ name: "ESPR Soundbar", slug: "espr-soundbar", skus: [] }, catalog)).toEqual([]);
  });
});

describe("option names and descriptions", () => {
  it("joins field values in field order", () => {
    expect(optionName({ Resolution: "Full HD 1080p", "Screen size": "40\"" }, ["Screen size", "Resolution"])).toBe("40\" Full HD 1080p");
    expect(optionName({}, ["Color"])).toBe("Default");
  });
  it("describes only what was entered", () => {
    expect(draftDescription({ name: "QLED TV", brand: "ESPR", category: "ESPR TVs", fields: ["Screen size", "Resolution"], options: [{ attributes: { "Screen size": "55\"" } }, { attributes: { "Screen size": "65\"" } }] }))
      .toBe("ESPR QLED TV from our ESPR TVs range.\n- Screen size: 55\", 65\"");
  });
  it("adds keys products already use to the configured fields", () => {
    expect(fieldsFor("espr-tvs", ["Screen size", "Panel"])).toEqual(["Screen size", "Resolution", "Panel"]);
    expect(fieldsFor("unknown")).toEqual([]);
  });
});
