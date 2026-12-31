import { describe, expect, it } from "vitest";
import { TEST_RESUME_PHONE } from "../../tests/test-phone";
import { resumePhone } from "./resume-phone";

describe("resumePhone", () => {
  it("returns the trimmed value", () => {
    expect(resumePhone({ RESUME_PHONE: "  +99 8642 097531 " })).toBe(
      "+99 8642 097531",
    );
  });

  it("unset, empty or blank means no phone", () => {
    expect(resumePhone({})).toBeUndefined();
    expect(resumePhone({ RESUME_PHONE: "" })).toBeUndefined();
    expect(resumePhone({ RESUME_PHONE: "   " })).toBeUndefined();
  });

  it("reads process.env by default (the Vitest env sets the dummy)", () => {
    expect(resumePhone()).toBe(TEST_RESUME_PHONE);
  });
});
