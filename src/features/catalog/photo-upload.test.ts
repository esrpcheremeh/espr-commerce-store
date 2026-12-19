import { describe, expect, it } from "vitest";
import { isProductPhotoPath, photoPath, photoProblem } from "./photo-upload";

const P = "11111111-2222-3333-4444-555555555555";

describe("photo uploads", () => {
  it("accepts JPEG, PNG and WebP up to 5 MB", () => {
    expect(photoProblem({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(photoProblem({ type: "image/webp", size: 5 * 1024 * 1024 })).toBeNull();
    expect(photoProblem({ type: "image/gif", size: 1000 })).toMatch(/JPEG/);
    expect(photoProblem({ type: "image/png", size: 5 * 1024 * 1024 + 1 })).toMatch(/5 MB/);
    expect(photoProblem({ type: "image/png", size: 0 })).toMatch(/empty/);
  });

  it("builds paths inside the product's folder and accepts only those", () => {
    const path = photoPath(P, "image/png", "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee");
    expect(path).toBe(`${P}/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.png`);
    expect(isProductPhotoPath(P, path)).toBe(true);
    expect(isProductPhotoPath("99999999-2222-3333-4444-555555555555", path)).toBe(false);
    expect(isProductPhotoPath(P, `${P}/../x.png`)).toBe(false);
    expect(isProductPhotoPath(P, `${P}/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee.svg`)).toBe(false);
  });
});
