import { defineConfig, devices } from "@playwright/test";
import { TEST_RESUME_PHONE } from "./tests/test-phone";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: { baseURL: "http://localhost:3100" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "bun run build && bun run start -p 3100",
    url: "http://localhost:3100",
    // Never reuse a running server: one started by hand loads .env.local and would send real email.
    reuseExistingServer: false,
    timeout: 180_000,
    // Never send real email from tests, even when .env.local holds a Resend key.
    // The made-up phone overrides any real RESUME_PHONE in .env.local.
    env: { RESEND_API_KEY: "", RESUME_PHONE: TEST_RESUME_PHONE },
  },
});
