import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against the local dev server (local D1 + dev auth bypass).
 * They create uniquely-named records in the local database and never touch production.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:5173",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev -- --port 5173 --strictPort",
    url: "http://localhost:5173/api/search?q=a",
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
