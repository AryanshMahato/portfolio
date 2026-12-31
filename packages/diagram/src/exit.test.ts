import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("the package under Bun", () => {
  it("lets the process exit after rendering", () => {
    const script = `
      import { renderDiagram } from "./index";
      import { testConfig } from "./test-support";
      const r = await renderDiagram('node a "A"\\nnode b "B"\\na -> b', testConfig, "x");
      console.log(r.html.length > 0 ? "rendered" : "empty");
    `;
    const res = spawnSync("bun", ["--eval", script], {
      cwd: __dirname,
      timeout: 20_000,
      encoding: "utf8",
    });
    expect(res.stdout.trim()).toBe("rendered");
    expect(res.signal).toBeNull();
    expect(res.status).toBe(0);
  }, 30_000);
});
