import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BRAND, BRANDS } from "./brand";

describe("brand identity", () => {
  it("defaults to ESPR so production does not change without NEXT_PUBLIC_BRAND", () => {
    expect(process.env.NEXT_PUBLIC_BRAND ?? "espr").toBe(BRAND.id);
  });

  it("every brand's logo and icon files exist", () => {
    for (const b of Object.values(BRANDS)) {
      const files = [b.logo.src, b.logo.white, ...Object.entries(b.icons).filter(([k]) => k !== "faviconType").map(([, v]) => v)];
      for (const f of files) expect(existsSync(join(process.cwd(), "public", f)), `${b.id}: ${f}`).toBe(true);
    }
  });

  it("keeps the registered company name for Hug Choice", () => {
    expect(BRANDS.hugchoice.legalName).toBe("Hug Choice LLC");
    expect(BRANDS.hugchoice.copyrightHolder).toBe("Hug Choice LLC");
  });
});
