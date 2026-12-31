import { describe, expect, it } from "vitest";
import { uses } from "@/content";
import { LOGO_SKILLS, spriteId } from "@/icons/registry";
import { buildSprite, buildUsesSprite } from "@/icons/sprite";
import { USES_LOGO_NAMES, usesLogoFor, usesLogoId } from "@/icons/uses-logos";

const items = uses.flatMap((c) => c.items);
const VENDORED = ["zoxide", "jq", "Cognee"];

describe("uses logos", () => {
  it("every uses item has exactly one of a logo or a monogram", () => {
    for (const i of items)
      expect(Boolean(usesLogoFor(i.name)), i.name).not.toBe(Boolean(i.mono));
  });

  it("monograms are the approved ones", () => {
    expect(
      Object.fromEntries(
        items.filter((i) => i.mono).map((i) => [i.name, i.mono]),
      ),
    ).toEqual({
      Rio: "rio",
      GitButler: "gb",
      Zellij: "zj",
      k9s: "k9s",
      lazygit: "lg",
      fzf: "fzf",
      ripgrep: "rg",
      eza: "eza",
      delta: "dlt",
      thefuck: "tf",
      Codex: "cx",
      Antigravity: "ag",
      "Superpowers skills": "sp",
      "Custom skills": "cs",
    });
  });

  it("the three repo logos are vendored, the rest are Simple Icons", () => {
    for (const n of USES_LOGO_NAMES)
      expect(usesLogoFor(n)?.kind, n).toBe(
        VENDORED.includes(n) ? "vendored" : "si",
      );
    expect(USES_LOGO_NAMES.filter((n) => VENDORED.includes(n)).sort()).toEqual(
      [...VENDORED].sort(),
    );
  });

  it("vendored bodies are single-colour and self-contained", () => {
    for (const n of VENDORED) {
      const l = usesLogoFor(n);
      if (l?.kind !== "vendored") throw new Error(`${n} is not vendored`);
      expect(l.body, n).not.toMatch(
        /\sfill=(?!"none"|'none')|\sstroke=(?!"none"|'none'|"currentColor")|\s(style|class|mask|filter|id|xlink:href)=|<style|url\(#|<linearGradient|<radialGradient|<image/,
      );
      expect(l.body.trim().length, n).toBeGreaterThan(0);
      expect(l.viewBox, n).toMatch(/^[\d.\s-]+$/);
    }
  });

  it("only registers uses item names", () => {
    const names = new Set(items.map((i) => i.name));
    expect(USES_LOGO_NAMES.filter((n) => !names.has(n))).toEqual([]);
  });

  it("uses sprite has one symbol per logo, home sprite is unchanged", () => {
    const usesSprite = buildUsesSprite();
    for (const n of USES_LOGO_NAMES)
      expect(usesSprite, n).toContain(`id="${usesLogoId(n)}"`);
    const home = buildSprite();
    expect(home).not.toContain('id="uses-');
    expect(home.match(/<symbol/g)?.length).toBe(
      new Set(LOGO_SKILLS.map(spriteId)).size,
    );
  });
});
