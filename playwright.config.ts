import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests run against two production builds of the app (`npm run build:e2e` first; shop pages are
 * pre-rendered, so the fixtures setting must be present at build time, as on Vercel):
 *  - :3100 with preview fixtures on (sample catalogue, admin preview), no Supabase connection;
 *  - :3101 with fixtures off, to prove production-like access control (admin requires sign-in);
 *  - :3102 the US market (Hug Choice brand) with fixtures on: guided checkout on desktop, tablet and phone.
 * No test touches Supabase or any live system.
 */
const fixtures = "http://127.0.0.1:3100";
const strict = "http://127.0.0.1:3101";
const us = "http://127.0.0.1:3102";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"], ["html", { open: "never" }]] : "list",
  use: { trace: "off", screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", testIgnore: /access-control|us-[^/]*\.spec/, use: { ...devices["Desktop Chrome"], baseURL: fixtures } },
    { name: "mobile", testIgnore: /access-control|layout|us-[^/]*\.spec/, use: { ...devices["Pixel 7"], baseURL: fixtures } },
    { name: "access-control", testMatch: /access-control/, use: { ...devices["Desktop Chrome"], baseURL: strict } },
    { name: "us-desktop", testMatch: /us-[^/]*\.spec/, use: { ...devices["Desktop Chrome"], baseURL: us } },
    { name: "us-tablet", testMatch: /us-[^/]*\.spec/, use: { ...devices["iPad (gen 7)"], browserName: "chromium", baseURL: us } },
    { name: "us-mobile", testMatch: /us-[^/]*\.spec/, use: { ...devices["Pixel 7"], baseURL: us } },
  ],
  webServer: [
    { command: "npx next start -p 3100", url: `${fixtures}/robots.txt`, env: { ESPR_PREVIEW_FIXTURES: "1" }, reuseExistingServer: false, timeout: 60_000 },
    { command: "npx next start -p 3101", url: `${strict}/robots.txt`, env: { ESPR_PREVIEW_FIXTURES: "0", NEXT_DIST_DIR: ".next-strict" }, reuseExistingServer: false, timeout: 60_000 },
    {
      command: "npx next start -p 3102", url: `${us}/robots.txt`, reuseExistingServer: false, timeout: 60_000,
      env: { ESPR_PREVIEW_FIXTURES: "1", NEXT_DIST_DIR: ".next-us", NEXT_PUBLIC_MARKET: "us", NEXT_PUBLIC_BRAND: "hugchoice" },
    },
  ],
});
