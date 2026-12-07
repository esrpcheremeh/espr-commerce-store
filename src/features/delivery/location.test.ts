import { describe, expect, it } from "vitest";
import { fromPhoton, normaliseDigitalAddress, normaliseRegion, searchLocalPlaces } from "./location";

describe("delivery location", () => {
  it("suggests places by prefix with their city and region", () => {
    const [first] = searchLocalPlaces("east le");
    expect(first).toEqual({ place: "East Legon", city: "Accra", region: "Greater Accra", lat: 5.6357, lon: -0.1618 });
    expect(searchLocalPlaces("kum")[0]?.region).toBe("Ashanti");
    expect(searchLocalPlaces("")).toEqual([]);
  });

  it("maps OpenStreetMap results to Ghana regions and rejects other countries", () => {
    expect(normaliseRegion("Greater Accra Region")).toBe("Greater Accra");
    expect(fromPhoton({ name: "Osu", street: "Oxford Street", city: "Accra", state: "Greater Accra Region", countrycode: "GH" }, [-0.18, 5.55]))
      .toEqual({ place: "Osu", city: "Accra", region: "Greater Accra", details: "Oxford Street", lon: -0.18, lat: 5.55 });
    expect(fromPhoton({ name: "Lomé", state: "Maritime", countrycode: "TG" })).toBeNull();
  });

  it("tidies GhanaPost GPS addresses", () => {
    expect(normaliseDigitalAddress("ga1838164")).toBe("GA-183-8164");
    expect(normaliseDigitalAddress("AK-0123-4567")).toBe("AK-0123-4567");
    expect(normaliseDigitalAddress("hello")).toBeNull();
  });
});
