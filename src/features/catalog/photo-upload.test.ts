import { describe, expect, it } from "vitest";
import { isStagedPath, photoProblem, stagedPath } from "./photo-upload";

describe("photo uploads", () => {
  it("accepts JPEG, PNG and WebP up to 5 MB", () => {
    expect(photoProblem({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(photoProblem({ type: "image/webp", size: 5 * 1024 * 1024 })).toBeNull();
    expect(photoProblem({ type: "image/gif", size: 1000 })).toMatch(/JPEG/);
    expect(photoProblem({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toMatch(/5 MB/);
    expect(photoProblem({ type: "image/png", size: 0 })).toMatch(/empty/);
  });

  it("builds staged paths and accepts only those", () => {
    const path = stagedPath("image/png", "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee");
    expect(path).toBe("imports/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.png");
    expect(isStagedPath(path)).toBe(true);
    expect(isStagedPath("imports/../x.png")).toBe(false);
    expect(isStagedPath("imports/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.svg")).toBe(false);
    expect(isStagedPath("11111111-2222-3333-4444-555555555555/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.png")).toBe(false);
  });
});
