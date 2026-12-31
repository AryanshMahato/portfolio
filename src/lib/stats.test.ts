import { describe, expect, it } from "vitest";
import * as c from "@/content";
import {
  countAward,
  driverTabs,
  homeStats,
  numberWord,
  yearsBuilding,
} from "@/lib/stats";

describe("yearsBuilding", () => {
  it("counts whole years from the earliest start", () => {
    expect(yearsBuilding(c.experience, new Date("2026-11-25"))).toBe(7);
    expect(yearsBuilding(c.experience, new Date("2026-05-31"))).toBe(6);
  });
});

describe("countAward", () => {
  it("counts Developer of the Quarter awards", () => {
    expect(countAward(c.achievements, "Developer of the Quarter")).toBe(2);
  });
});

describe("numberWord", () => {
  it("spells one to ten and keeps larger numbers as digits", () => {
    expect(numberWord(6)).toBe("six");
    expect(numberWord(12)).toBe("12");
  });
});

describe("homeStats", () => {
  it("derives the four strip cells from content", () => {
    expect(homeStats(c, new Date("2026-11-25"))).toEqual([
      { value: "750M+", label: "records ingested, 100% data integrity" },
      { value: "7+ yrs", label: "building end to end" },
      { value: "2×", label: "Developer of the Quarter" },
      { value: "AWS · Claude", label: "certified architect" },
    ]);
  });
});

describe("driverTabs", () => {
  const tabs = driverTabs(c.skills, c.home.dailyDrivers);
  const inGroup = (g: string) =>
    c.skills.filter((s) => s.group === g).map((s) => s.name);

  it("all = core skills, then the curated daily drivers", () => {
    const core = c.skills.filter((s) => s.level === "core").map((s) => s.name);
    expect(tabs.all).toEqual([...core, ...c.home.dailyDrivers]);
  });

  it("maps the other tabs to skill groups", () => {
    expect(tabs.frontend).toEqual(inGroup("Frontend"));
    expect(tabs.backend).toEqual(inGroup("Backend"));
    expect(tabs.cloud).toEqual(inGroup("Cloud & DevOps"));
    expect(tabs.data).toEqual(inGroup("Data"));
    expect(tabs.ai).toEqual(inGroup("AI Tooling"));
  });
});
