import { describe, expect, it } from "vitest";
import { formatClock, msToNextMinute } from "@/lib/clock";

describe("formatClock", () => {
  it("follows US daylight saving", () => {
    expect(
      formatClock(new Date("2026-01-15T12:00:00Z"), "America/New_York"),
    ).toBe("07:00");
    expect(
      formatClock(new Date("2026-07-15T12:00:00Z"), "America/New_York"),
    ).toBe("08:00");
  });

  it("rolls over midnight into the next day", () => {
    expect(formatClock(new Date("2026-11-25T20:00:00Z"), "Asia/Tokyo")).toBe(
      "05:00",
    );
  });

  it("handles the half-hour IST offset", () => {
    expect(formatClock(new Date("2026-11-25T00:00:00Z"), "Asia/Kolkata")).toBe(
      "05:30",
    );
  });
});

describe("msToNextMinute", () => {
  it("waits until the next minute starts", () => {
    expect(msToNextMinute(new Date("2026-12-12T10:00:00.000Z"))).toBe(60_000);
    expect(msToNextMinute(new Date("2026-12-12T10:00:59.250Z"))).toBe(750);
    expect(msToNextMinute(new Date("2026-12-12T10:00:30.000Z"))).toBe(30_000);
  });
});
