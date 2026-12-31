import { describe, expect, it } from "vitest";
import config from "../../playwright.config";

describe("playwright config", () => {
  it("never reuses a server that could hold a real Resend key", () => {
    const server = Array.isArray(config.webServer)
      ? config.webServer[0]
      : config.webServer;
    expect(server?.reuseExistingServer).toBe(false);
    expect(server?.env?.RESEND_API_KEY).toBe("");
  });
});
