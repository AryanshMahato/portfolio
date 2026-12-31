import { describe, expect, it } from "vitest";
import { home } from "@/content";
import { flagships, nextFlagship, otherProjects } from "@/lib/projects";

describe("projects helpers", () => {
  it("flagships follow home.featured order", () => {
    expect(flagships().map((p) => p.slug)).toEqual(home.featured);
  });

  it("otherProjects has four non-flagship entries", () => {
    const others = otherProjects();
    expect(others).toHaveLength(4);
    expect(others.every((p) => p.tier !== "flagship")).toBe(true);
  });

  it("nextFlagship advances and wraps", () => {
    expect(nextFlagship("go-ecommerce-platform")?.slug).toBe(
      "telecom-ingestion-engine",
    );
    const last = home.featured[home.featured.length - 1];
    expect(nextFlagship(last)?.slug).toBe(home.featured[0]);
    expect(nextFlagship("nope")).toBeUndefined();
  });
});
