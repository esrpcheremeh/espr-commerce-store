import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND, BRANDS } from "./brand";

describe("brand identity", () => {
  it("defaults to ESPR so production does not change without NEXT_PUBLIC_BRAND", () => {
    expect(process.env.NEXT_PUBLIC_BRAND ?? "espr").toBe(BRAND.id);
  });

  it("every brand's logo and icon files exist", () => {
    for (const b of Object.values(BRANDS)) {
      const files = [b.logo.src, b.logo.white, b.logo.email, ...Object.entries(b.icons).filter(([k]) => k !== "faviconType").map(([, v]) => v)];
      for (const f of files) expect(existsSync(join(process.cwd(), "public", f)), `${b.id}: ${f}`).toBe(true);
    }
  });

  it("every brand uses the official ESPR logo (owner 2026-12-20)", () => {
    for (const b of Object.values(BRANDS)) expect(b.logo.src).toBe("/brand/espr/espr-logo.svg");
  });

  it("both logo SVGs are genuine vector paths with a transparent background and the slogan", () => {
    for (const f of [BRAND.logo.src, BRAND.logo.white]) {
      const svg = readFileSync(join(process.cwd(), "public", f), "utf8");
      expect(svg).toContain("<path");
      expect(svg).not.toMatch(/<image|data:image|<rect/);
      expect(svg).toContain("Choose Smart. Live better.");
      expect(svg).toContain(`viewBox="75 143 ${BRAND.logo.width} ${BRAND.logo.height}"`);
    }
    expect(readFileSync(join(process.cwd(), "public", BRAND.logo.white), "utf8")).not.toMatch(/fill="#(?!FFFFFF)/i);
  });

  it("logo files are named only in src/config/brand.ts (pages use BrandLogo)", () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
    const offenders = walk(join(process.cwd(), "src"))
      .filter((f) => /\.(tsx?|css)$/.test(f) && !f.endsWith("config/brand.ts") && !f.endsWith("brand.test.ts"))
      .filter((f) => /\/brand\/[a-z]+\/[a-z-]*logo/.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });

  it("keeps the registered company name for Hug Choice", () => {
    expect(BRANDS.hugchoice.legalName).toBe("Hug Choice LLC");
    expect(BRANDS.hugchoice.copyrightHolder).toBe("Hug Choice LLC");
  });
});
