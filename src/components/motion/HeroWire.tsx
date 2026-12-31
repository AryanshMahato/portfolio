/**
 * Lays out the server-rendered decorative wire from the hero node to the profile card.
 * It only sets attributes on the existing SVG (React owns the hero, so nothing is inserted),
 * and `data-wire-ready` lets CSS show it once it has real geometry.
 */
export function heroWire(scope: ParentNode): (() => void) | undefined {
  const from = scope.querySelector<HTMLElement>("[data-wire-from]");
  const to = scope.querySelector<HTMLElement>("[data-wire-to]");
  const svg = scope.querySelector<SVGSVGElement>("svg[data-hero-wire]");
  const host = svg?.parentElement;
  const path = svg?.querySelector("path");
  if (!from || !to || !svg || !host || !path) return undefined;

  let disposed = false;
  const layout = () => {
    if (disposed) return;
    const h = host.getBoundingClientRect();
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const x1 = a.right - h.left;
    const y1 = a.top + a.height / 2 - h.top;
    const x2 = b.left - h.left;
    const y2 = b.top + b.height / 2 - h.top;
    const visible = x2 > x1 + 8;
    svg.style.visibility = visible ? "visible" : "hidden";
    if (!visible) return;
    svg.setAttribute("viewBox", `0 0 ${h.width} ${h.height}`);
    const mid = (x1 + x2) / 2;
    path.setAttribute(
      "d",
      `M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}`,
    );
    svg.dataset.wireReady = "";
  };

  layout();
  window.addEventListener("resize", layout);
  const ro = new ResizeObserver(layout);
  ro.observe(host);
  document.fonts?.ready.then(layout).catch(() => {});

  return () => {
    disposed = true;
    window.removeEventListener("resize", layout);
    ro.disconnect();
    delete svg.dataset.wireReady;
    svg.style.removeProperty("visibility");
    if (svg.getAttribute("style") === "") svg.removeAttribute("style");
    svg.removeAttribute("viewBox");
    path.removeAttribute("d");
  };
}
