import { describe, expect, it } from "vitest";
import { home } from "@/content";
import { hoursLabel, panelCopy, time12 } from "./timezone-copy";

const t = home.timezone;
const at = new Date("2026-12-10T12:00:00Z");
const region = (key: string) => {
  const r = t.regions.find((x) => x.key === key);
  if (!r) throw new Error(key);
  return r;
};

describe("time12", () => {
  it("prints 12-hour times", () => {
    expect(time12(0)).toBe("12am");
    expect(time12(540)).toBe("9am");
    expect(time12(720)).toBe("12pm");
    expect(time12(930)).toBe("3:30pm");
    expect(time12(1560)).toBe("2am");
  });
});

describe("hoursLabel", () => {
  it("drops the decimal when whole", () => {
    expect(hoursLabel(390)).toBe("6.5 hours");
    expect(hoursLabel(540)).toBe("9 hours");
    expect(hoursLabel(60)).toBe("1 hour");
  });

  it("spells out quarter hours instead of rounding", () => {
    expect(hoursLabel(405)).toBe("6 hours 45 minutes");
    expect(hoursLabel(75)).toBe("1 hour 15 minutes");
    expect(hoursLabel(45)).toBe("45 minutes");
  });
});

describe("panelCopy", () => {
  it("New York in its own city time", () => {
    const us = region("US");
    expect(
      panelCopy({ region: us, tz: us.tz, own: false, at, t }),
    ).toMatchObject({
      when: "9am – 3:30pm New York time",
      hours: "6.5 hours of your 9 to 6",
      mine: "that's 7:30pm–2am IST for me",
    });
  });

  it("says when the whole day is covered", () => {
    const eu = region("EU");
    expect(panelCopy({ region: eu, tz: eu.tz, own: false, at, t }).hours).toBe(
      "9 hours of your 9 to 6 (all of it)",
    );
  });

  it("uses the visitor's own zone as 'your time'", () => {
    expect(
      panelCopy({
        region: region("US"),
        tz: "America/Los_Angeles",
        own: true,
        at,
        t,
      }).when,
    ).toBe("9am – 12:30pm your time");
  });

  it("joins two windows with 'and'", () => {
    const c = panelCopy({
      region: region("US"),
      tz: "Pacific/Honolulu",
      own: true,
      at,
      t,
    });
    expect(c.when).toBe("9am – 10:30am and 4:30pm – 6pm your time");
    expect(c.mine).toBe("that's 12:30am–2am and 8am–9:30am IST for me");
    expect(c.windows).toHaveLength(2);
  });

  it("states when there is no overlap", () => {
    const c = panelCopy({
      region: region("US"),
      tz: "America/New_York",
      own: false,
      at,
      t: { ...t, hours: { start: "08:00", end: "10:00" } },
    });
    expect(c).toMatchObject({ when: t.copy.none, hours: "", mine: "" });
  });
});
