import { describe, expect, it } from "vitest";
import { carrierFor } from "./carrier";

describe("carrierFor", () => {
  it("recognises each carrier's own number format", () => {
    expect(carrierFor("1Z999AA10123456784")?.name).toBe("UPS");
    expect(carrierFor("9400 1000 0000 0000 0000 00")?.name).toBe("USPS");
    expect(carrierFor("EC123456789US")?.name).toBe("USPS");
    expect(carrierFor("123456789012")?.name).toBe("FedEx");
    expect(carrierFor("1234567890")?.name).toBe("DHL");
  });
  it("links to the carrier's tracking page with the number", () => {
    expect(carrierFor("1z999aa10123456784")?.trackUrl).toBe("https://www.ups.com/track?tracknum=1Z999AA10123456784");
  });
  it("prefers the carrier an admin chose", () => {
    expect(carrierFor("HCE0DB8D1F83EC", "fedex")).toEqual({ id: "fedex", name: "FedEx", trackUrl: "https://www.fedex.com/fedextrack/?trknbr=HCE0DB8D1F83EC", logo: "/carriers/fedex.svg" });
    expect(carrierFor("1Z999AA10123456784", "usps")?.name).toBe("USPS");
  });
  it("names no carrier for numbers it cannot place", () => {
    expect(carrierFor("HCE0DB8D1F83EC")).toBeNull();
    expect(carrierFor("")).toBeNull();
    expect(carrierFor(null)).toBeNull();
  });
});
