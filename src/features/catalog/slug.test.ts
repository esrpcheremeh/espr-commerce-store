import { describe, expect, it } from "vitest";
import { slugify } from "./slug";

describe("slugify", () => {
  it("creates clean slugs", () => {
    expect(slugify("Rice Cooker 1.8 L")).toBe("rice-cooker-1-8-l");
    expect(slugify("Home & Kitchen")).toBe("home-and-kitchen");
    expect(slugify("  Café crème!! ")).toBe("cafe-creme");
  });
});
