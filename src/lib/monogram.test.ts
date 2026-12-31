import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MONOGRAM_COLORS, monogramDataUri, monogramSvg } from "./monogram";

describe("monogram", () => {
  it("matches the dark theme's accent and background", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const value = (name: string) =>
      css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
    expect(MONOGRAM_COLORS.fill).toBe(value("--accent"));
    expect(MONOGRAM_COLORS.ink).toBe(value("--bg"));
  });

  it("is a 32-unit square drawn with shapes, not text", () => {
    const svg = monogramSvg();
    expect(svg).toContain('viewBox="0 0 32 32"');
    expect(svg).toContain(MONOGRAM_COLORS.fill);
    expect(svg).toContain(MONOGRAM_COLORS.ink);
    expect(svg).not.toContain("<text");
  });

  it("data URI encodes the same SVG", () => {
    const uri = monogramDataUri();
    expect(uri.startsWith("data:image/svg+xml,")).toBe(true);
    expect(decodeURIComponent(uri.slice(uri.indexOf(",") + 1))).toBe(
      monogramSvg(),
    );
  });
});
