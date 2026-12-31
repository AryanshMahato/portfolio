import { describe, expect, it } from "vitest";
import { profile } from "@/content";
import { initials, siteHost } from "@/lib/profile";

describe("profile helpers", () => {
  it("derives initials and host from content", () => {
    expect(initials(profile.name)).toBe("AM");
    expect(siteHost(profile)).toBe("aryansh.dev");
  });
});
