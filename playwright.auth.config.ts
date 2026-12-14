import { defineConfig, devices } from "@playwright/test";

/**
 * Sign-in e2e tests against the BUILT worker in password mode, in a real browser
 * (curl does not reproduce browser Origin / Referrer-Policy behaviour).
 * Run `npm run build` first; uses an isolated local D1 state and a test password.
 */
const port = process.env.E2E_AUTH_PORT ?? "8791";

export default defineConfig({
  testDir: "./e2e-auth",
  workers: 1,
  use: { baseURL: `http://localhost:${port}`, ...devices["Desktop Chrome"] },
  webServer: {
    command: "npx tsx scripts/e2e-auth-server.ts",
    url: `http://localhost:${port}/favicon.svg`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
