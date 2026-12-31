import { describe, expect, it } from "vitest";
import { regionFor, sharedWindows } from "./overlap";

const winter = new Date("2026-12-10T12:00:00Z");
const summer = new Date("2026-07-10T12:00:00Z");
const w = (tz: string, at = winter) =>
  sharedWindows({
    homeTz: "Asia/Kolkata",
    hours: { start: "08:00", end: "02:00" },
    workday: { start: "09:00", end: "18:00" },
    tz,
    at,
  });

describe("sharedWindows", () => {
  it("Berlin winter: the whole workday", () => {
    expect(w("Europe/Berlin").local).toEqual([{ start: 540, end: 1080 }]);
    expect(w("Europe/Berlin").home).toEqual([{ start: 810, end: 1350 }]);
  });

  it("New York winter: 9am to 3:30pm, 7:30pm to 2am IST", () => {
    const r = w("America/New_York");
    expect(r.local).toEqual([{ start: 540, end: 930 }]);
    expect(r.home).toEqual([{ start: 1170, end: 1560 }]);
    expect(r.minutes).toBe(390);
  });

  it("New York summer: 7.5 hours", () => {
    expect(w("America/New_York", summer).minutes).toBe(450);
  });

  it("Sydney winter (AEDT): 1:30pm to 6pm", () => {
    expect(w("Australia/Sydney").local).toEqual([{ start: 810, end: 1080 }]);
  });

  it("Sydney summer (AEST): 5.5 hours", () => {
    expect(w("Australia/Sydney", summer).minutes).toBe(330);
  });

  it("Tokyo: 11:30am to 6pm", () => {
    expect(w("Asia/Tokyo").local).toEqual([{ start: 690, end: 1080 }]);
  });

  it("Los Angeles winter: 9am to 12:30pm", () => {
    expect(w("America/Los_Angeles").local).toEqual([{ start: 540, end: 750 }]);
  });

  it("Honolulu: two windows", () => {
    const r = w("Pacific/Honolulu");
    expect(r.local).toEqual([
      { start: 540, end: 630 },
      { start: 990, end: 1080 },
    ]);
    expect(r.home).toEqual([
      { start: 30, end: 120 },
      { start: 480, end: 570 },
    ]);
  });

  it("Adelaide (+10:30 in December): 1pm to 6pm", () => {
    expect(w("Australia/Adelaide").local).toEqual([{ start: 780, end: 1080 }]);
  });

  it("DST switch uses the date given", () => {
    expect(
      w("America/New_York", new Date("2026-03-08T04:00:00Z")).minutes,
    ).toBe(390);
    expect(
      w("America/New_York", new Date("2026-03-09T16:00:00Z")).minutes,
    ).toBe(450);
  });

  it("on the switch day, before and after the switch, uses that day's offset", () => {
    for (const at of ["2026-03-08T06:30:00Z", "2026-03-08T16:00:00Z"])
      expect(w("America/New_York", new Date(at)).minutes).toBe(450);
    expect(w("America/Chicago", new Date("2026-03-08T07:30:00Z")).minutes).toBe(
      390,
    );
  });

  it("no overlap returns nothing", () => {
    expect(
      sharedWindows({
        homeTz: "Asia/Kolkata",
        hours: { start: "08:00", end: "10:00" },
        workday: { start: "09:00", end: "18:00" },
        tz: "America/New_York",
        at: winter,
      }),
    ).toEqual({ local: [], home: [], minutes: 0 });
  });
});

const R = [
  { key: "EU", match: ["Europe/"] },
  {
    key: "US",
    match: [
      "America/New_York",
      "America/Los_Angeles",
      "America/Indiana/",
      "US/",
    ],
  },
  { key: "AUS", match: ["Australia/"] },
  { key: "JP", match: ["Asia/Tokyo"] },
];

describe("regionFor", () => {
  it("matches prefixes and exact zones", () => {
    expect(regionFor("Europe/London", R)).toBe("EU");
    expect(regionFor("America/Los_Angeles", R)).toBe("US");
    expect(regionFor("America/Indiana/Indianapolis", R)).toBe("US");
    expect(regionFor("US/Eastern", R)).toBe("US");
    expect(regionFor("Australia/Perth", R)).toBe("AUS");
    expect(regionFor("Asia/Tokyo", R)).toBe("JP");
  });

  it("returns null for anything else", () => {
    for (const z of [
      "America/Toronto",
      "America/Sao_Paulo",
      "Asia/Kolkata",
      "Etc/UTC",
      "",
    ])
      expect(regionFor(z, R)).toBeNull();
  });
});
