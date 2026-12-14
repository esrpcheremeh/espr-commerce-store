import { describe, expect, it } from "vitest";
import data from "./data/us-places.json";
import { checkPlace, suggestPlaces, type PlaceGroup } from "./us-places";

const groups = data as PlaceGroup[];

describe("suggestPlaces", () => {
  it("offers states and the largest cities from the first letter", () => {
    const s = suggestPlaces(groups, "p");
    expect(s[0]).toMatchObject({ kind: "state", state: "PA", label: "Pennsylvania" });
    expect(s.map((x) => x.label)).toContain("Philadelphia, PA");
  });
  it("narrows to a state typed after the city or chosen already", () => {
    expect(suggestPlaces(groups, "philadelphia, pa")[0]).toMatchObject({ kind: "city", city: "Philadelphia", state: "PA" });
    expect(suggestPlaces(groups, "spring", { state: "IL" }).every((x) => x.state === "IL")).toBe(true);
    expect(suggestPlaces(groups, "new york")[0]).toMatchObject({ kind: "state", state: "NY" });
    expect(suggestPlaces(groups, "new york").find((x) => x.kind === "city")).toMatchObject({ city: "New York", state: "NY" });
  });
  it("finds cities by a later word", () => {
    expect(suggestPlaces(groups, "angeles").map((x) => x.label)).toContain("Los Angeles, CA");
  });
  it("completes ZIP codes, the chosen city's first", () => {
    const z = suggestPlaces(groups, "191", { city: "Philadelphia", state: "PA" });
    expect(z[0]).toMatchObject({ kind: "zip", city: "Philadelphia", state: "PA" });
    expect(z.every((x) => x.kind === "zip" && x.zip.startsWith("191"))).toBe(true);
    expect(suggestPlaces(groups, "10001")[0]).toMatchObject({ kind: "zip", zip: "10001", city: "New York", state: "NY" });
  });
  it("covers every state and D.C., and nothing else", () => {
    expect(new Set(groups.map((g) => g[0])).size).toBe(51);
    expect(suggestPlaces(groups, "")).toEqual([]);
    expect(suggestPlaces(groups, "zzzzqq")).toEqual([]);
  });
});

describe("checkPlace", () => {
  const groups = data as PlaceGroup[];
  it("matches a ZIP code to its city and state, ignoring case", () => {
    expect(checkPlace(groups, { city: "new york", state: "NY", zip: "10001" })).toEqual({ status: "match" });
    expect(checkPlace(groups, { city: "Beverly Hills", state: "CA", zip: "90210-1234" })).toEqual({ status: "match" });
  });
  it("names the place a ZIP code belongs to when it does not match", () => {
    expect(checkPlace(groups, { city: "Boston", state: "MA", zip: "10001" })).toEqual({ status: "mismatch", city: "New York", state: "NY" });
  });
  it("never rejects a ZIP code it does not know", () => {
    expect(checkPlace(groups, { city: "Anywhere", state: "NY", zip: "00000" })).toEqual({ status: "unknown" });
    expect(checkPlace(groups, { city: "Anywhere", state: "NY", zip: "123" })).toEqual({ status: "unknown" });
  });
});
