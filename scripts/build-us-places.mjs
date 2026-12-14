// Builds src/features/delivery/data/us-places.json: every ZIP code of the 50 states and D.C. with
// its city, grouped as [state, city, [zips]] for the checkout's city / ZIP suggestions.
// Source: lib/codes.js of the npm package zipcodes@8.0.0 (BSD licence; US data from
// federalgovernmentzipcodes.us, derived from USPS data). Read as text, never executed:
//   npm pack zipcodes@8.0.0 && tar xzf zipcodes-8.0.0.tgz
//   node scripts/build-us-places.mjs package/lib/codes.js
import { readFileSync, writeFileSync } from "node:fs";

const STATES = new Set("AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" "));
const text = readFileSync(process.argv[2], "utf8");
const start = text.indexOf("{");
const end = text.indexOf("};", start);
const codes = JSON.parse(text.slice(start, end + 1));

const groups = new Map();
for (const c of Object.values(codes)) {
  if (c.country !== "US" || !STATES.has(c.state) || !/^\d{5}$/.test(c.zip) || !c.city) continue;
  const city = c.city.trim().replace(/\s+/g, " ").toLowerCase().replace(/(^|[\s\-'.])([a-z])/g, (_, p, l) => p + l.toUpperCase()).replace(/\bMc ([A-Z])/g, "Mc$1");
  const key = `${c.state}|${city}`;
  if (!groups.has(key)) groups.set(key, [c.state, city, []]);
  groups.get(key)[2].push(c.zip);
}
const out = [...groups.values()].map(([s, city, zips]) => [s, city, zips.sort()]).sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
writeFileSync(new URL("../src/features/delivery/data/us-places.json", import.meta.url), JSON.stringify(out));
console.log(`${out.length} cities, ${out.reduce((n, g) => n + g[2].length, 0)} ZIP codes`);
