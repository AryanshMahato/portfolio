import { describe, expect, it } from "vitest";
import { profile } from "@/content";
import { splitHeadline } from "@/lib/headline";

describe("splitHeadline", () => {
  it("splits the headline around the node phrase", () => {
    expect(splitHeadline(profile.headline, "hardest problems")).toEqual({
      lead: "I lead engineering teams,",
      dim: " and I'm the engineer other seniors bring their ",
      node: "hardest problems",
      tail: " to.",
    });
  });

  it("throws when the phrase is missing", () => {
    expect(() => splitHeadline(profile.headline, "easy wins")).toThrow();
  });
});
