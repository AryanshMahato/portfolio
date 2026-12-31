import { describe, expect, it } from "vitest";
import { HEAD_SCRIPT, THEME_KEY } from "@/app/head-script";

type Fakes = {
  stored?: string | null;
  storageThrows?: boolean;
  rich?: boolean;
  navigator?: object;
};

function run({
  stored = null,
  storageThrows = false,
  rich = false,
  navigator = {},
}: Fakes) {
  const dataset: Record<string, string> = {};
  const document = { documentElement: { dataset } };
  const localStorage = {
    getItem(key: string) {
      if (storageThrows) throw new Error("blocked");
      return key === THEME_KEY ? stored : null;
    },
  };
  const matchMedia = () => ({ matches: rich });
  new Function(
    "document",
    "localStorage",
    "matchMedia",
    "navigator",
    HEAD_SCRIPT,
  )(document, localStorage, matchMedia, navigator);
  return dataset;
}

describe("HEAD_SCRIPT", () => {
  it("applies a stored light theme", () => {
    expect(run({ stored: "light" }).theme).toBe("light");
  });

  it("defaults to dark when nothing is stored", () => {
    expect(run({}).theme).toBe("dark");
  });

  it("falls back to dark when storage throws", () => {
    expect(() => run({ storageThrows: true })).not.toThrow();
    expect(run({ storageThrows: true }).theme).toBe("dark");
  });

  it("sets the motion tier from the media query", () => {
    expect(run({ rich: true }).motion).toBe("rich");
    expect(run({ rich: false }).motion).toBe("lite");
  });

  it("marks Apple platforms as mac", () => {
    expect(
      run({ navigator: { userAgentData: { platform: "macOS" } } }).platform,
    ).toBe("mac");
    expect(run({ navigator: { platform: "MacIntel" } }).platform).toBe("mac");
    expect(run({ navigator: { platform: "iPhone" } }).platform).toBe("mac");
  });

  it("leaves other platforms unmarked", () => {
    expect(run({ navigator: { platform: "Win32" } }).platform).toBeUndefined();
    expect(
      run({ navigator: { userAgentData: { platform: "Windows" } } }).platform,
    ).toBeUndefined();
    expect(
      run({ navigator: { platform: "Linux x86_64" } }).platform,
    ).toBeUndefined();
  });

  it("survives a navigator that throws", () => {
    const navigator = {
      get platform(): string {
        throw new Error("blocked");
      },
    };
    expect(() => run({ navigator })).not.toThrow();
    const d = run({ navigator, stored: "light" });
    expect(d.theme).toBe("light");
    expect(d.motion).toBe("lite");
    expect(d.platform).toBeUndefined();
  });
});
