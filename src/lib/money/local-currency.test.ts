import { describe, expect, it } from "vitest";
import { COUNTRY_CURRENCY, currencyForCountry, formatConverted } from "./local-currency";

describe("local currency", () => {
  it("knows the currency of each country", () => {
    expect(currencyForCountry("KE")).toBe("KES");
    expect(currencyForCountry("de")).toBe("EUR");
    expect(currencyForCountry("GB")).toBe("GBP");
    expect(currencyForCountry("NG")).toBe("NGN");
    expect(currencyForCountry("ZZ")).toBeNull();
    expect(currencyForCountry(null)).toBeNull();
    expect(Object.keys(COUNTRY_CURRENCY).length).toBeGreaterThan(230);
    for (const c of Object.values(COUNTRY_CURRENCY)) expect(c).toMatch(/^[A-Z]{3}$/);
  });

  it("converts and rounds for reading, never inventing a figure", () => {
    expect(formatConverted(49900, 129, "KES", "en-US")).toMatch(/^KES\s64,371$/);
    expect(formatConverted(999, 0.92, "EUR", "en-US")).toBe("€9.19");
    expect(formatConverted(49900, 150, "JPY", "en-US")).toBe("¥74,850");
    expect(formatConverted(49900, undefined, "KES", "en-US")).toBeNull();
    expect(formatConverted(49900, 0, "KES", "en-US")).toBeNull();
    expect(formatConverted(49900, 2, "NOTACURRENCY", "en-US")).toBeNull();
  });
});
