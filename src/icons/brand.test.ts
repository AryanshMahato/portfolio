import { describe, expect, it } from "vitest";
import { brandStyle, contrastRatio, PANEL } from "@/icons/brand";
import { LOGO_SKILLS, logoFor } from "@/icons/registry";
import { USES_LOGO_NAMES, usesLogoFor } from "@/icons/uses-logos";

describe("brand colour on hover", () => {
  it("computes WCAG contrast", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1, 5);
  });

  it("uses a brand colour only where it stays visible on that theme's panel", () => {
    expect(brandStyle("000000")).toEqual({ "--brand-light": "#000000" });
    expect(brandStyle("FFFFFF")).toEqual({ "--brand-dark": "#FFFFFF" });
  });

  it("never sets a brand colour below 3:1 on any logo", () => {
    const hexes = [
      ...LOGO_SKILLS.map((n) => logoFor(n)),
      ...USES_LOGO_NAMES.map((n) => usesLogoFor(n)),
    ].flatMap((l) => (l?.kind === "si" ? [l.hex] : []));
    expect(hexes.length).toBeGreaterThan(40);
    for (const hex of hexes) {
      const s = brandStyle(hex) as Record<string, string>;
      if (s["--brand-dark"])
        expect(
          contrastRatio(s["--brand-dark"], PANEL.dark),
          hex,
        ).toBeGreaterThanOrEqual(3);
      if (s["--brand-light"])
        expect(
          contrastRatio(s["--brand-light"], PANEL.light),
          hex,
        ).toBeGreaterThanOrEqual(3);
    }
  });
});
