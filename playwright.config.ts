import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
/** Set E2E_BASE_URL to test a deployed site (e.g. https://tnufa-two.vercel.app) instead of a local build. */
const REMOTE = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // a deployed site is slower than a local build (network round trips)
  timeout: REMOTE ? 120_000 : 30_000,
  reporter: "list",
  use: {
    baseURL: REMOTE ?? `http://localhost:${PORT}`,
    locale: "he-IL",
    timezoneId: "Asia/Jerusalem",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "iphone", use: { ...devices["iPhone 13"], browserName: "chromium" } },
  ],
  webServer: REMOTE
    ? undefined
    : {
        command: `npm run start -- -p ${PORT}`,
        port: PORT,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
