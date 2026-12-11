import { describe, expect, it } from "vitest";
import { defaultAuthorName, formatAverage, ratingDistribution, ratingSentence, reviewCountLabel, starFills } from "./rating";

describe("starFills", () => {
  it("rounds to the nearest half star", () => {
    expect(starFills(4.8)).toEqual(["full", "full", "full", "full", "full"]);
    expect(starFills(4.3)).toEqual(["full", "full", "full", "full", "half"]);
    expect(starFills(4.2)).toEqual(["full", "full", "full", "full", "empty"]);
    expect(starFills(1)).toEqual(["full", "empty", "empty", "empty", "empty"]);
  });
  it("clamps out-of-range values", () => {
    expect(starFills(7)).toEqual(Array(5).fill("full"));
    expect(starFills(-1)).toEqual(Array(5).fill("empty"));
  });
});

describe("labels", () => {
  it("formats averages and counts", () => {
    expect(formatAverage(4)).toBe("4.0");
    expect(reviewCountLabel(1)).toBe("1 review");
    expect(reviewCountLabel(1286)).toBe("1,286 reviews");
    expect(ratingSentence({ average: 4.75, count: 2 })).toBe("Rated 4.8 out of 5 from 2 reviews");
  });
  it("counts reviews per star", () => {
    expect(ratingDistribution([5, 5, 3, 1])).toEqual([
      { stars: 5, count: 2 }, { stars: 4, count: 0 }, { stars: 3, count: 1 }, { stars: 2, count: 0 }, { stars: 1, count: 1 },
    ]);
  });
});

describe("defaultAuthorName", () => {
  it("uses the first name and last initial only", () => {
    expect(defaultAuthorName("Ama Kofi mensah")).toBe("Ama M.");
    expect(defaultAuthorName("  Kwame ")).toBe("Kwame");
    expect(defaultAuthorName("")).toBe("");
    expect(defaultAuthorName(null)).toBe("");
  });
});
