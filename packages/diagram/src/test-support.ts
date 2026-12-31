// Shared by the package's tests only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "./config";
import { parse } from "./parse";
import type { Model } from "./types";

export const testConfig = defineConfig({
  fonts: {
    mono: { family: "monospace", advance: 0.6 },
    sans: { family: "sans-serif", advance: 0.56 },
  },
  defaultFont: "mono",
  images: {
    logo: (name) =>
      name === "nope"
        ? undefined
        : {
            viewBox: "0 0 24 24",
            body: `<path d="M0 0h24v24H0z" data-logo="${name}"/>`,
          },
  },
  narrowest: 324,
});

export function fixture(name: string): string {
  return readFileSync(
    join(import.meta.dirname, "..", "fixtures", `${name}.diagram`),
    "utf8",
  );
}

/** Parses source that must be valid; throws with the diagnostics otherwise. */
export function model(source: string): Model {
  const { model, diagnostics } = parse(source);
  const errors = diagnostics.filter((d) => d.severity === "error");
  if (errors.length) throw new Error(JSON.stringify(errors));
  return model;
}
