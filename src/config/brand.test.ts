import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND, BRANDS } from "./brand";

describe("brand identity", () => {
  it("defaults to ESPR so production does not change without NEXT_PUBLIC_BRAND", () => {
    expect(process.env.NEXT_PUBLIC_BRAND ?? "espr").toBe(BRAND.id);
  });

  it("every brand's logo and icon files exist", () => {
    for (const b of Object.values(BRANDS)) {
      const files = [b.logo.src, b.logo.email, ...Object.entries(b.icons).filter(([k]) => k !== "faviconType").map(([, v]) => v)];
      for (const f of files) expect(existsSync(join(process.cwd(), "public", f)), `${b.id}: ${f}`).toBe(true);
    }
  });

  it("every brand uses the official ESPR logo (owner 2026-12-20)", () => {
    for (const b of Object.values(BRANDS)) expect(b.logo.src).toBe("/brand/espr/espr-logo.svg");
  });

  it("the logo SVG is genuine vector paths, not an embedded picture", () => {
    const svg = readFileSync(join(process.cwd(), "public", BRAND.logo.src), "utf8");
    expect(svg).toContain("<path");
    expect(svg).not.toMatch(/<image|data:image/);
  });

  it("keeps the registered company name for Hug Choice", () => {
    expect(BRANDS.hugchoice.legalName).toBe("Hug Choice LLC");
    expect(BRANDS.hugchoice.copyrightHolder).toBe("Hug Choice LLC");
  });
});
