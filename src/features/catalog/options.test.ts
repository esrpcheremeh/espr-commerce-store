import { describe, expect, it } from "vitest";
import { optionGroups, selectionOf, valueAvailable, variantFor } from "./options";
import type { CatalogVariant } from "./types";

const v = (id: string, name: string, attributes: Record<string, string>, inStock = true): CatalogVariant => ({
  id, name, sku: id, pricePesewas: "100", compareAtPesewas: null, inStock, attributes,
});

describe("product options", () => {
  it("offers nothing for a single variant", () => {
    expect(optionGroups([v("a", "Standard", {})])).toEqual([]);
  });

  it("lists variant names when attributes are missing or differ", () => {
    const list = [v("a", "Silicone strap", {}), v("b", "Metal strap", {})];
    const groups = optionGroups(list);
    expect(groups).toEqual([{ name: "Option", values: ["Silicone strap", "Metal strap"] }]);
    expect(selectionOf(list[1]!, groups)).toEqual({ Option: "Metal strap" });
    expect(variantFor(list, groups, { Option: "Metal strap" }).id).toBe("b");
  });

  it("builds one group per shared attribute and resolves combinations", () => {
    const list = [
      v("a", "8/128", { RAM: "8 GB", Storage: "128 GB" }),
      v("b", "8/256", { RAM: "8 GB", Storage: "256 GB" }),
      v("c", "12/256", { RAM: "12 GB", Storage: "256 GB" }, false),
    ];
    const groups = optionGroups(list);
    expect(groups).toEqual([{ name: "RAM", values: ["8 GB", "12 GB"] }, { name: "Storage", values: ["128 GB", "256 GB"] }]);
    expect(variantFor(list, groups, { RAM: "8 GB", Storage: "256 GB" }).id).toBe("b");
    // 12 GB + 128 GB does not exist: keep the picked RAM, take the closest real variant.
    expect(variantFor(list, groups, { RAM: "12 GB", Storage: "128 GB" }, "RAM").id).toBe("c");
    expect(valueAvailable(list, groups, { RAM: "12 GB", Storage: "256 GB" }, "Storage", "128 GB")).toEqual({ exists: false, inStock: false });
    expect(valueAvailable(list, groups, { RAM: "8 GB", Storage: "128 GB" }, "RAM", "12 GB")).toEqual({ exists: false, inStock: false });
    expect(valueAvailable(list, groups, { RAM: "8 GB", Storage: "256 GB" }, "RAM", "12 GB")).toEqual({ exists: true, inStock: false });
  });

  it("drops attributes that never change", () => {
    const list = [v("a", "S", { Size: "S", Colour: "Blue" }), v("b", "M", { Size: "M", Colour: "Blue" })];
    expect(optionGroups(list)).toEqual([{ name: "Size", values: ["S", "M"] }]);
  });
});
