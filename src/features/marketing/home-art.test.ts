import { describe, expect, it } from "vitest";
import { categoryTone } from "./home-art";

describe("categoryTone", () => {
  it("uses the approved mockup tone for each ESPR category", () => {
    expect(categoryTone("espr-tvs", 3)).toBe("card-tone-sky");
    expect(categoryTone("espr-audio", 0)).toBe("card-tone-blue");
    expect(categoryTone("espr-tv-accessories", 0)).toBe("card-tone-lavender");
    expect(categoryTone("espr-charging", 0)).toBe("card-tone-ice");
  });

  it("gives other categories a coloured tone in order, never none", () => {
    expect(categoryTone("other", 0)).toBe("card-tone-sky");
    expect(categoryTone("other", 5)).toBe("card-tone-blue");
  });
});
