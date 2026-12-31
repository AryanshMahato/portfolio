import { describe, expect, it } from "vitest";
import { findDiscretionLeaks } from "@/lib/discretion";

describe("findDiscretionLeaks", () => {
  it("flags prod's availability sentences", () => {
    expect(
      findDiscretionLeaks(
        "I'm available for technical leadership roles and consulting projects",
      ),
    ).not.toEqual([]);
    expect(
      findDiscretionLeaks(
        "Available for overlapping hours with teams across different time zones",
      ),
    ).not.toEqual([]);
  });

  it("flags job-seeking phrases case-insensitively", () => {
    for (const s of [
      "Open to Work",
      "Seeking new roles",
      "Looking for my next challenge",
      "Available for hire",
      "Hiring me? Let's talk",
      "Open to opportunities",
    ]) {
      expect(findDiscretionLeaks(s), s).not.toEqual([]);
    }
  });

  it("allows neutral wording", () => {
    expect(
      findDiscretionLeaks("Get in touch. Let's talk about your architecture."),
    ).toEqual([]);
  });
});
