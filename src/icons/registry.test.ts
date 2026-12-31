import { describe, expect, it } from "vitest";
import { skills } from "@/content";
import { LOGO_SKILLS, logoFor, REGISTERED } from "@/icons/registry";

describe("logo registry", () => {
  const names = new Set(skills.map((s) => s.name));

  it("only registers real skill names", () => {
    expect(REGISTERED.filter((n) => !names.has(n))).toEqual([]);
  });

  it("every core skill has a logo", () => {
    const core = skills.filter((s) => s.level === "core").map((s) => s.name);
    expect(core.filter((n) => !logoFor(n))).toEqual([]);
  });

  it("uses Devicon for brands Simple Icons removed", () => {
    expect(logoFor("AWS")?.kind).toBe("devicon");
    expect(logoFor("C#")?.kind).toBe("devicon");
  });

  it("uses Simple Icons where available", () => {
    expect(logoFor("React")?.kind).toBe("si");
  });

  it("has no logo for practices", () => {
    expect(logoFor("Mentoring")).toBeUndefined();
  });

  it("covers a healthy share of skills, in skills order", () => {
    expect(LOGO_SKILLS.length).toBeGreaterThanOrEqual(40);
    const order = skills
      .map((s) => s.name)
      .filter((n) => LOGO_SKILLS.includes(n));
    expect(LOGO_SKILLS).toEqual(order);
  });

  it("every logo has drawable content", () => {
    for (const n of LOGO_SKILLS) {
      const l = logoFor(n);
      if (l?.kind === "si") expect(l.path.length, n).toBeGreaterThan(10);
      if (l?.kind === "devicon") expect(l.body.length, n).toBeGreaterThan(10);
    }
  });
});

describe("Motion", () => {
  it("uses the Motion library's mark, not the Framer design tool's", () => {
    expect(logoFor("Motion (Framer Motion)")?.kind).toBe("devicon");
  });
});
