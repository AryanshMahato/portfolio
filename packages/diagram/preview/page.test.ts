import { describe, expect, it } from "vitest";
import { fixture, testConfig } from "../src/test-support";
import { previewPage } from "./page";

describe("previewPage", () => {
  it("lays out steps like the host: beside only when the wide layout fits", async () => {
    const html = await previewPage(
      [
        { path: "kitchen-sink.diagram", source: fixture("kitchen-sink") },
        { path: "plain.diagram", source: 'node a "A"\nnode b "B"\na -> b' },
      ],
      testConfig,
    );
    expect(html).not.toMatch(/\.pv-stage\{display:grid/);
    const rule = html.match(
      /@container \(min-width: (\d+)px\)\{\[data-diagram="pv0"\] \.dg-stage\{display:grid/,
    );
    expect(rule).not.toBeNull();
    const sw = Number(html.match(/wide from (\d+)px/)?.[1]);
    expect(Number(rule?.[1])).toBe(sw + 328);
    // A file without steps gets no step list and no two-column rule.
    expect(html).not.toContain('[data-diagram="pv1"] .dg-stage');
  });

  it("renders diagrams, diagnostics and warnings", async () => {
    const chain = ["a", "b", "c", "d", "e", "f"];
    const wideOnPhone = `diagram "Chain" { phone: right }\n${chain.map((n) => `node ${n} "Service ${n}"`).join("\n")}\n${chain
      .slice(1)
      .map((n, i) => `${chain[i]} -> ${n}`)
      .join("\n")}`;
    const html = await previewPage(
      [
        { path: "kitchen-sink.diagram", source: fixture("kitchen-sink") },
        { path: "broken.diagram", source: `node a "A"\na -> zz` },
        { path: "chain.diagram", source: wideOnPhone },
      ],
      testConfig,
    );
    expect(html).toMatch(/^<!doctype html>/);
    expect((html.match(/class="dg-root"/g) ?? []).length).toBe(2);
    expect(html).toContain("broken.diagram:2");
    expect(html).toContain("unknown node &quot;zz&quot;");
    expect(html).toContain("smallest label on the narrowest screen");
    expect(html).toContain("data-dg-steps-list");
    expect(html).toContain("data-dg-sticky");
    // The source is shown, escaped.
    expect(html).toContain("a -&gt; zz");
  });
});
