import { afterEach, describe, expect, it, vi } from "vitest";
import {
  contactEvent,
  depthsReached,
  EVENT_NAMES,
  eventFromDataset,
  networkFor,
  notrackAction,
  track,
  trackAttrs,
} from "./analytics";
import type { ContactValues } from "./contact-fields";
import { findDiscretionLeaks } from "./discretion";

const EMPTY_VALUES: ContactValues = {
  service: "",
  stage: "",
  timeline: "",
  engagement: "",
  name: "",
  email: "",
  link: "",
  timezone: "",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("event names", () => {
  it("fit Umami's 50 characters and pass the discretion check", () => {
    for (const n of EVENT_NAMES) {
      expect(n.length).toBeLessThanOrEqual(50);
      expect(findDiscretionLeaks(n)).toEqual([]);
    }
  });
});

describe("trackAttrs and eventFromDataset", () => {
  it("writes data-track attributes", () => {
    expect(
      trackAttrs("resume-download", { variant: "polyglot", format: "pdf" }),
    ).toEqual({
      "data-track": "resume-download",
      "data-track-variant": "polyglot",
      "data-track-format": "pdf",
    });
  });

  it("reads them back from a dataset", () => {
    expect(
      eventFromDataset({
        track: "resume-download",
        trackVariant: "polyglot",
        trackFormat: "pdf",
        other: "x",
      }),
    ).toEqual({
      name: "resume-download",
      props: { variant: "polyglot", format: "pdf" },
    });
    expect(eventFromDataset({ track: "email-copy" })).toEqual({
      name: "email-copy",
    });
  });

  it("ignores unknown or missing names", () => {
    expect(eventFromDataset({ track: "nope" })).toBeNull();
    expect(eventFromDataset({})).toBeNull();
  });
});

describe("networkFor", () => {
  it("names the network of a link", () => {
    expect(networkFor("https://www.linkedin.com/in/x")).toBe("linkedin");
    expect(networkFor("https://github.com/x")).toBe("github");
    expect(networkFor("https://www.credly.com/badges/1")).toBe("credly");
    expect(networkFor("https://blogs.aryansh.dev")).toBe("old-blog");
    expect(networkFor("https://example.org/a")).toBe("example.org");
  });
});

describe("contactEvent", () => {
  const fd = new FormData();
  for (const [k, v] of Object.entries({
    service: "Cloud Architecture",
    stage: "live",
    timeline: "asap",
    engagement: "review",
    name: "Jane",
    email: "j@x.com",
    link: "x.com",
    timezone: "UTC",
  }))
    fd.set(k, v);

  it("sends only the four choices when sent", () => {
    expect(contactEvent({ status: "sent" }, fd)).toEqual({
      name: "contact-sent",
      props: {
        service: "Cloud Architecture",
        stage: "live",
        timeline: "asap",
        engagement: "review",
      },
    });
  });

  it("sends the reason when it failed", () => {
    expect(contactEvent({ status: "limit", values: EMPTY_VALUES }, fd)).toEqual(
      { name: "contact-failed", props: { reason: "limit" } },
    );
    expect(contactEvent({ status: "error", values: EMPTY_VALUES }, fd)).toEqual(
      { name: "contact-failed", props: { reason: "error" } },
    );
  });

  it("counts nothing for corrections", () => {
    expect(
      contactEvent({ status: "tooFast", values: EMPTY_VALUES }, fd),
    ).toBeNull();
    expect(
      contactEvent({ status: "invalid", errors: {}, values: EMPTY_VALUES }, fd),
    ).toBeNull();
  });
});

describe("depthsReached", () => {
  it("returns the thresholds newly passed", () => {
    expect(depthsReached(400, 1000, [])).toEqual([]);
    expect(depthsReached(500, 1000, [])).toEqual([50]);
    expect(depthsReached(950, 1000, [50])).toEqual([90]);
    expect(depthsReached(1000, 1000, [50, 90])).toEqual([]);
    expect(depthsReached(800, 800, [])).toEqual([50, 90]);
  });
});

describe("notrackAction", () => {
  it("reads ?notrack=1 and ?notrack=0 only", () => {
    expect(notrackAction("?notrack=1")).toBe("disable");
    expect(notrackAction("?a=b&notrack=0")).toBe("enable");
    expect(notrackAction("?notrack=yes")).toBeNull();
    expect(notrackAction("")).toBeNull();
  });
});

describe("track", () => {
  it("does nothing without the tracker", () => {
    vi.stubGlobal("window", {});
    expect(() => track("email-copy")).not.toThrow();
  });

  it("forwards to the tracker", () => {
    const calls: unknown[] = [];
    vi.stubGlobal("window", {
      umami: { track: (...a: unknown[]) => calls.push(a) },
    });
    track("theme-toggle", { to: "light" });
    expect(calls).toEqual([["theme-toggle", { to: "light" }]]);
  });

  it("never throws when the tracker does", () => {
    vi.stubGlobal("window", {
      umami: {
        track: () => {
          throw new Error("boom");
        },
      },
    });
    expect(() => track("email-copy")).not.toThrow();
  });
});
