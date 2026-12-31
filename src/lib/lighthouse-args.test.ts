import { describe, expect, it } from "vitest";
import { parseLighthouseArgs } from "./lighthouse-args";

describe("parseLighthouseArgs", () => {
  it("reads a URL on its own", () => {
    expect(parseLighthouseArgs(["http://localhost:3100/contact"])).toEqual({
      url: "http://localhost:3100/contact",
    });
  });

  it("reads a URL and --out in either order", () => {
    const want = { url: "http://x/", out: "f.json" };
    expect(parseLighthouseArgs(["http://x/", "--out", "f.json"])).toEqual(want);
    expect(parseLighthouseArgs(["--out", "f.json", "http://x/"])).toEqual(want);
  });

  it("defaults to the local server", () => {
    expect(parseLighthouseArgs([])).toEqual({ url: "http://localhost:3100/" });
    expect(parseLighthouseArgs(["--out", "f.json"])).toEqual({
      url: "http://localhost:3100/",
      out: "f.json",
    });
  });

  it("marks a staged run, which skips the crawlability audit", () => {
    expect(
      parseLighthouseArgs([
        "https://s.vercel.app/",
        "--staged",
        "--out",
        "f.json",
      ]),
    ).toEqual({ url: "https://s.vercel.app/", out: "f.json", staged: true });
  });
});
