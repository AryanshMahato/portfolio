import { describe, expect, it } from "vitest";
import { formatPeriod, formatYearMonth } from "@/lib/period";

describe("formatYearMonth", () => {
  it("shows a short month and the year", () => {
    expect(formatYearMonth("2026-02")).toBe("Feb 2026");
    expect(formatYearMonth("2020-11")).toBe("Nov 2020");
  });
});

describe("formatPeriod", () => {
  it("joins start and end with an arrow", () => {
    expect(formatPeriod({ start: "2026-02", end: "2026-11" })).toBe(
      "Feb 2026 → Nov 2026",
    );
  });

  it("collapses a single month", () => {
    expect(formatPeriod({ start: "2024-12", end: "2024-12" })).toBe("Dec 2024");
  });

  it("marks an open end as now", () => {
    expect(formatPeriod({ start: "2026-02", end: null })).toBe(
      "Feb 2026 → now",
    );
  });
});
