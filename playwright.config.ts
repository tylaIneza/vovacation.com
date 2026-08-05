import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  // Specs share real database state (see e2e/fixtures.ts) rather than
  // mocking the backend — running them in parallel would race each other.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  // Generous: against `next dev` (not a production build), Turbopack
  // compiles each route on its first visit in a run, which can push a
  // single test well past Playwright's 30s default — confirmed while
  // building this suite (see loginViaUI's comment in fixtures.ts).
  timeout: 60_000,
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev",
    url: baseURL,
    // Locally, reuse whatever dev server is already running instead of
    // fighting Next's single-instance-per-project lock; CI always starts
    // clean since nothing is listening yet.
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
