import { describe, expect, it } from "vitest";
import { findDiscretionLeaks } from "@/lib/discretion";
import { findEmDashes } from "@/lib/typography";
import { TEST_RESUME_PHONE } from "../../tests/test-phone";
import { MACHINE_FILES } from "./machine-files";

const ALLOWED_HOSTS = [
  "https://aryansh.dev",
  "https://www.credly.com",
  "https://github.com",
  "https://in.linkedin.com",
  "https://blogs.aryansh.dev",
  "https://raw.githubusercontent.com/jsonresume/",
];

describe("machine-readable files", () => {
  it("serves the four files at their paths", () => {
    expect(MACHINE_FILES.map((f) => f.path)).toEqual([
      "/resume.md",
      "/resume.json",
      "/llms.txt",
      "/llms-full.txt",
    ]);
  });

  for (const f of MACHINE_FILES) {
    describe(f.path, () => {
      const body = f.body();

      it("never carries the phone number", () => {
        expect(body).not.toContain(TEST_RESUME_PHONE);
        expect(body.replace(/\D/g, "")).not.toContain(
          TEST_RESUME_PHONE.replace(/\D/g, ""),
        );
      });

      it("has no em dash or availability wording", () => {
        expect(findEmDashes(body)).toBe(0);
        expect(findDiscretionLeaks(body)).toEqual([]);
      });

      it("links only the owner's own sites and profiles", () => {
        for (const url of body.match(/https?:\/\/[^\s)"<>]+/g) ?? [])
          expect(
            ALLOWED_HOSTS.some((h) => url.startsWith(h)),
            url,
          ).toBe(true);
      });

      it("is deterministic and ends with a newline", () => {
        expect(f.body()).toBe(body);
        expect(body.endsWith("\n")).toBe(true);
      });
    });
  }

  it("/resume.json parses as JSON", () => {
    const json = MACHINE_FILES.find((f) => f.path === "/resume.json");
    expect(() => JSON.parse(json?.body() ?? "")).not.toThrow();
  });
});
