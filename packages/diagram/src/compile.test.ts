import { describe, expect, it } from "vitest";
import { renderDiagram } from "./compile";
import { testConfig } from "./test-support";

const two =
  'node a "A" { style: hot }\nnode b "B" { image: logo:docker background }\na -> b';

describe("renderDiagram", () => {
  it("maps theme colour names in named styles", async () => {
    const r = await renderDiagram(
      `style hot { stroke: accent, fill: "#123456", dash: "4 2" }\n${two}`,
      testConfig,
      "s",
    );
    expect(r.diagnostics).toEqual([]);
    expect(r.html).toContain(
      ".dg-style-hot .dg-shape{stroke:var(--dg-accent);fill:#123456;stroke-dasharray:4 2}",
    );
  });

  it("refuses style values that could break out of the stylesheet", async () => {
    const r = await renderDiagram(
      `style hot { fill: "red}body{display:none" }\n${two}`,
      testConfig,
      "s",
    );
    expect(r.diagnostics).toEqual([
      expect.objectContaining({
        line: 1,
        severity: "error",
        message: expect.stringContaining('bad colour "red}body{display:none"'),
      }),
    ]);
    expect(r.html).not.toContain("body{");
  });

  it("clips a background image to its node's shape", async () => {
    const r = await renderDiagram(
      `style hot { stroke: accent }\n${two}`,
      testConfig,
      "c",
    );
    expect(r.diagnostics).toEqual([]);
    const clip = r.html.match(/<clipPath id="([^"]+)">/)?.[1];
    expect(clip).toBeTruthy();
    expect(r.html).toMatch(
      new RegExp(`class="dg-img dg-img-bg"[^>]*clip-path="url\\(#${clip}\\)"`),
    );
  });
});
