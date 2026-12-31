import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const tracked = () =>
  execSync("git ls-files", { encoding: "utf8" }).split("\n").filter(Boolean);

describe("repo hygiene", () => {
  it("no node_modules path is tracked (workspace packages included)", () => {
    const tracked = execSync("git ls-files", { encoding: "utf8" })
      .split("\n")
      .filter((f) => f.split("/").includes("node_modules"));
    expect(tracked).toEqual([]);
  });

  // Specs, plans and other notes live in the private portfolio-docs repo, cloned into
  // docs/superpowers/ and ignored here, so the public repo never carries them.
  it("no planning path is tracked", () => {
    const banned = (f: string) =>
      /^(docs\/superpowers|docs\/content|docs\/design|\.superpowers)\//.test(
        f,
      ) ||
      f === "docs/launch-checklist.md" ||
      f === "AGENTS.md";
    expect(tracked().filter(banned)).toEqual([]);
  });

  it("no tracked file points at the private notes", () => {
    const allowed = new Set([
      "CLAUDE.md",
      "src/content/CLAUDE.md",
      ".gitignore",
      "biome.json",
      "src/lib/repo-hygiene.test.ts",
    ]);
    const hits = tracked().filter(
      (f) =>
        !allowed.has(f) &&
        existsSync(f) &&
        readFileSync(f, "utf8").includes("docs/superpowers"),
    );
    expect(hits).toEqual([]);
  });

  it("vendored Devicon icons carry their MIT notice", () => {
    const src = readFileSync("src/icons/devicon.ts", "utf8");
    expect(src).toContain("MIT License");
    expect(src).toContain("Permission is hereby granted");
  });

  it("vendored /uses logos carry their licence and a change note", () => {
    const src = readFileSync("src/icons/uses-vendored.ts", "utf8");
    expect(src).toContain("MIT License");
    expect(src).toContain("Copyright 2020 Ajeet D'Souza");
    expect(src).toContain("CC BY 3.0");
    expect(src).toContain("Apache License 2.0");
    expect(src).toContain("modified: single colour, cropped");
    expect(src).not.toContain("gitbutler");
  });

  it("licence covers code and reserves content", () => {
    const licence = readFileSync("LICENSE", "utf8");
    for (const part of [
      "MIT License",
      "Copyright (c) 2026 Aryansh Mahato",
      "Permission is hereby granted",
      "src/content/",
      "all rights reserved",
      "src/icons/devicon.ts",
      "src/icons/uses-vendored.ts",
      "src/app/_og/fonts/ (the fonts, under the SIL Open Font License in OFL.txt)",
    ])
      expect(licence).toContain(part);
    const readme = readFileSync("README.md", "utf8");
    expect(readme).toContain("## Licence");
    expect(readme).not.toContain("docs/superpowers");
  });

  it("the owner's private folders are ignored, so git add . can't publish them", () => {
    for (const path of [".openidea/x", "Resume/x", ".env.local", "AGENTS.md"])
      expect(
        execSync(
          `git check-ignore -q ${path} && echo ignored || echo tracked`,
          {
            encoding: "utf8",
          },
        ).trim(),
        path,
      ).toBe("ignored");
  });
});
