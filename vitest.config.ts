import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";
import { TEST_RESUME_PHONE } from "./tests/test-phone";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    // A made-up phone, so the leak checks never see the real one from .env.local.
    env: { RESUME_PHONE: TEST_RESUME_PHONE },
    include: ["src/**/*.test.ts", "packages/*/{src,preview}/**/*.test.ts"],
  },
});
