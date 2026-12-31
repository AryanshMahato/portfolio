import { describe, expect, it } from "vitest";
import {
  type ContactValues,
  cleanField,
  contactBody,
  contactSubject,
  validateContact,
  zoneOffsetText,
} from "./contact";

const valid: ContactValues = {
  service: "Cloud Architecture",
  stage: "live",
  timeline: "asap",
  engagement: "review",
  name: "Jane",
  email: "jane@acme.com",
  link: "https://www.acme.com/x",
  timezone: "Europe/Berlin",
};

const errorsFor = (patch: Partial<ContactValues>) => {
  const r = validateContact({ ...valid, ...patch });
  return r.ok ? {} : r.errors;
};

describe("cleanField", () => {
  it("strips line breaks and control characters", () => {
    expect(cleanField("Jane\r\nBcc: x@y.z")).toBe("Jane Bcc: x@y.z");
    expect(cleanField("  a\u0000b\tc  ")).toBe("ab c");
  });

  it("reads a missing field as empty", () => {
    expect(cleanField(null)).toBe("");
  });
});

describe("validateContact", () => {
  it("accepts a complete answer", () => {
    expect(validateContact(valid)).toEqual({ ok: true });
    expect(validateContact({ ...valid, link: "" })).toEqual({ ok: true });
  });

  it("rejects missing or unknown choices", () => {
    for (const field of [
      "service",
      "stage",
      "timeline",
      "engagement",
    ] as const) {
      expect(errorsFor({ [field]: "" })[field], field).toBeTruthy();
      expect(errorsFor({ [field]: "hacker" })[field], field).toBeTruthy();
    }
    expect(errorsFor({ service: "Technical Leadership" }).service).toBeTruthy();
  });

  it("bounds the name", () => {
    expect(errorsFor({ name: "" }).name).toBeTruthy();
    expect(errorsFor({ name: "a".repeat(101) }).name).toBeTruthy();
    expect(errorsFor({ name: "a".repeat(100) }).name).toBeUndefined();
  });

  it("takes exactly one plausible email address", () => {
    for (const email of [
      "a@b",
      "a@b.co,c@d.co",
      "a b@c.co",
      `${"a".repeat(195)}@b.com`,
    ])
      expect(errorsFor({ email }).email, email).toBeTruthy();
    expect(errorsFor({ email: "jane@acme.com" }).email).toBeUndefined();
  });

  it("only takes http(s) links of reasonable length", () => {
    expect(errorsFor({ link: "javascript:alert(1)" }).link).toBeTruthy();
    expect(
      errorsFor({ link: `https://a.co/${"x".repeat(190)}` }).link,
    ).toBeTruthy();
    expect(errorsFor({ link: "not a url" }).link).toBeTruthy();
    expect(errorsFor({ link: "https://acme.com/x" }).link).toBeUndefined();
  });

  it("needs a real time zone", () => {
    expect(errorsFor({ timezone: "Mars/Base" }).timezone).toBeTruthy();
    expect(errorsFor({ timezone: "" }).timezone).toBeTruthy();
  });
});

describe("zoneOffsetText", () => {
  const jan = new Date("2026-01-15T12:00:00Z");
  const jul = new Date("2026-07-15T12:00:00Z");

  it("says how far behind or ahead the visitor is", () => {
    expect(zoneOffsetText("Europe/Berlin", "Asia/Kolkata", jan)).toBe(
      "Europe/Berlin, 4h30 behind you",
    );
    expect(zoneOffsetText("Europe/Berlin", "Asia/Kolkata", jul)).toBe(
      "Europe/Berlin, 3h30 behind you",
    );
    expect(zoneOffsetText("Asia/Tokyo", "Asia/Kolkata", jan)).toBe(
      "Asia/Tokyo, 3h30 ahead of you",
    );
    expect(zoneOffsetText("Asia/Dubai", "Asia/Kolkata", jan)).toBe(
      "Asia/Dubai, 1h30 behind you",
    );
    expect(zoneOffsetText("Asia/Singapore", "Asia/Kolkata", jan)).toBe(
      "Asia/Singapore, 2h30 ahead of you",
    );
    expect(zoneOffsetText("Asia/Calcutta", "Asia/Kolkata", jan)).toBe(
      "Asia/Calcutta, same time as you",
    );
  });

  it("drops zero minutes", () => {
    expect(zoneOffsetText("Asia/Tokyo", "Europe/Berlin", jan)).toBe(
      "Asia/Tokyo, 8h ahead of you",
    );
  });
});

describe("contactSubject", () => {
  it("summarises the answers for triage", () => {
    expect(contactSubject(valid)).toBe(
      "Contact: Cloud Architecture · Live, needs help · As soon as possible · Jane (acme.com)",
    );
    expect(contactSubject({ ...valid, link: "" })).toBe(
      "Contact: Cloud Architecture · Live, needs help · As soon as possible · Jane",
    );
  });
});

describe("contactBody", () => {
  it("lists every answer, the time zone gap and the full link", () => {
    const body = contactBody(valid, new Date("2026-01-15T12:00:00Z"));
    for (const s of [
      "Cloud Architecture",
      "Live, needs help",
      "As soon as possible",
      "A short review",
      "Jane",
      "jane@acme.com",
      "https://www.acme.com/x",
      "Europe/Berlin, 4h30 behind you",
    ])
      expect(body).toContain(s);
  });
});
