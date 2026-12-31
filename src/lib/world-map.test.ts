import { describe, expect, it } from "vitest";
import { WORLD_DOT_COUNT, WORLD_DOTS } from "./world-dots";
import { arcPath, isNight, nightPath, project, subsolar } from "./world-map";

const at = new Date("2026-12-10T12:00:00Z");

describe("project", () => {
  it("maps the corners of the map", () => {
    expect(project(-180, 80)).toEqual([0, 0]);
    expect(project(180, -56)).toEqual([360, 136]);
  });
});

describe("sun", () => {
  it("is over Greenwich at noon UTC, south in December", () => {
    const [lon, lat] = subsolar(at);
    expect(lon).toBeCloseTo(0, 0);
    expect(lat).toBeLessThan(-22);
  });

  it("knows day from night", () => {
    expect(isNight(0, -20, at)).toBe(false);
    expect(isNight(180, 20, at)).toBe(true);
  });

  it("draws the night side as a closed path", () => {
    expect(nightPath(at)).toMatch(/^M.*Z$/);
  });
});

describe("arcPath", () => {
  it("bows a quadratic curve upward from the midpoint", () => {
    expect(arcPath([10, 50], [100, 60])).toMatch(
      /^M10 50 Q55 \d+(\.\d+)? 100 60$/,
    );
  });
});

describe("land dots", () => {
  it("cover the land and not the ocean", () => {
    expect(WORLD_DOT_COUNT).toBeGreaterThan(600);
    expect(WORLD_DOT_COUNT).toBeLessThan(2000);
    const r = (v: number) => Math.round(v * 100) / 100;
    const [ix, iy] = project(76, 20).map(r);
    expect(WORLD_DOTS).toContain(`M${ix} ${iy}h0`);
    const [ox, oy] = project(-140, 0).map(r);
    expect(WORLD_DOTS).not.toContain(`M${ox} ${oy}h0`);
  });

  it("carry no float noise", () => {
    expect(WORLD_DOTS).not.toMatch(/\.\d{3,}/);
  });
});
