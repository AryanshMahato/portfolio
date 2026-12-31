import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderDiagram } from "../src/compile";
import type { HostConfig } from "../src/config";
import { esc } from "../src/packets";
import { stageCss } from "../src/stage";

const CSS = readFileSync(
  join(import.meta.dirname, "..", "src", "diagram.css"),
  "utf8",
);

const DEFAULT_THEME = `
:root{--dg-bg:#0b0f15;--dg-panel:#121a26;--dg-fg:#e8eef6;--dg-muted:rgba(232,238,246,.66);
--dg-line:rgba(148,180,220,.25);--dg-accent:#c6f24e;--dg-accent-2:#4ee0f2}
:root[data-theme=light]{--dg-bg:#f3f1eb;--dg-panel:#fbfaf7;--dg-fg:#14202e;--dg-muted:rgba(20,32,46,.72);
--dg-line:rgba(30,58,95,.22);--dg-accent:#b13a0a;--dg-accent-2:#1d4ed8}`;

const PAGE_CSS = `
*{box-sizing:border-box}
body{margin:0;background:var(--dg-bg);color:var(--dg-fg);font:15px/1.5 system-ui,sans-serif}
header{position:sticky;top:0;z-index:5;height:64px;display:flex;gap:10px;align-items:center;padding:0 24px;
background:var(--dg-bg);border-bottom:1px solid var(--dg-line)}
header b{flex:1;font-family:ui-monospace,monospace;font-weight:500}
button{font:500 13px ui-monospace,monospace;color:var(--dg-fg);background:var(--dg-panel);border:1px solid var(--dg-line);
padding:6px 12px;border-radius:8px;cursor:pointer}
button[aria-pressed=true]{border-color:var(--dg-accent);color:var(--dg-accent)}
main{max-width:1560px;margin:0 auto;padding:24px clamp(16px,4vw,64px) 40vh}
h2{margin:48px 0 4px;font-size:26px}
.pv-file{font:12px ui-monospace,monospace;color:var(--dg-muted)}
.pv-diags{list-style:none;padding:0;margin:12px 0;font:13px ui-monospace,monospace}
.pv-error{color:#ff6b6b}.pv-warning{color:#f2b84e}
.pv-frame{margin-top:16px}
.phone .pv-frame{width:390px;margin:16px auto 0;border:1px solid var(--dg-line);border-radius:28px;padding:22px 15px}
.pv-fig{position:relative;container-type:inline-size;margin:0}
.dg-stage{display:flex;flex-direction:column;gap:24px}
[data-dg-steps-list]{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}
[data-dg-step]{border:1px solid var(--dg-line);background:var(--dg-panel);border-radius:10px;padding:14px}
[data-dg-step] b{display:block}[data-dg-step] span{font-size:13px;color:var(--dg-muted)}
details{margin:16px 0}summary{cursor:pointer;color:var(--dg-muted);font:13px ui-monospace,monospace}
pre{background:var(--dg-panel);border:1px solid var(--dg-line);border-radius:10px;padding:14px;overflow:auto;font:12.5px/1.55 ui-monospace,monospace}
.dg-note{font-size:14px}`;

/** The preview page: every file rendered with the host's config, its diagnostics and source. */
export async function previewPage(
  files: { path: string; source: string }[],
  config: HostConfig,
  script = "",
): Promise<string> {
  const sections: string[] = [];
  for (const [i, f] of files.entries()) {
    const r = await renderDiagram(f.source, config, `pv${i}`);
    const diags = r.diagnostics.length
      ? `<ul class="pv-diags">${r.diagnostics
          .map(
            (d) =>
              `<li class="pv-${d.severity}">${esc(`${f.path}:${d.line}: ${d.severity}: ${d.message}`)}</li>`,
          )
          .join("")}</ul>`
      : "";
    const steps = r.description.steps.length
      ? `<ol data-dg-steps-list>${r.description.steps
          .map(
            (s, k) =>
              `<li data-dg-step data-dg-ids="${esc(s.ids.join(","))}"><b>${k + 1}. ${esc(s.title)}</b><span>${esc(s.labels.join(", "))}</span></li>`,
          )
          .join("")}</ol>`
      : "";
    // The same step layout as the host: beside only when the wide layout fits next to it.
    const stage = steps
      ? `<style>${stageCss(r.id, r.switchWidth, r.description.stepMode)}</style>`
      : "";
    const figure = r.html
      ? `<div class="pv-frame"><figure class="pv-fig" data-diagram="${r.id}">${stage}<div class="dg-stage"><div data-dg-sticky><div class="dg-root" data-dg="${r.id}">${r.html}</div></div>${steps}</div></figure></div>`
      : "";
    sections.push(
      `<section><h2>${esc(f.path)}</h2><p class="pv-file">wide from ${r.switchWidth}px · smallest phone label ${r.phoneLabelPx.toFixed(1)}px</p>${diags}${figure}<details><summary>Source</summary><pre>${esc(f.source)}</pre></details></section>`,
    );
  }
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Diagram preview</title><style>${config.themeCss ?? DEFAULT_THEME}${CSS}${PAGE_CSS}</style></head><body>
<header><b>diagram preview</b><button data-view="desktop">desktop</button><button data-view="phone">phone</button>
<button data-theme="dark">dark</button><button data-theme="light">light</button></header>
<main>${sections.join("")}</main>
<script>
const root=document.documentElement;root.dataset.theme=localStorage.dgTheme||"dark";
document.body.classList.add(localStorage.dgView||"desktop");
document.querySelectorAll("[data-view]").forEach(b=>{b.setAttribute("aria-pressed",document.body.classList.contains(b.dataset.view));b.onclick=()=>{localStorage.dgView=b.dataset.view;location.reload()}});
document.querySelectorAll("[data-theme]").forEach(b=>{b.setAttribute("aria-pressed",root.dataset.theme===b.dataset.theme);b.onclick=()=>{localStorage.dgTheme=b.dataset.theme;location.reload()}});
let v0;setInterval(async()=>{try{const v=await (await fetch("/__v")).text();if(v0&&v!==v0)location.reload();v0=v}catch{}},1000);
</script>
${script ? `<script type="module">${script}</script>` : ""}
</body></html>`;
}
