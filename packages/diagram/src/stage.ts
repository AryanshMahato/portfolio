/**
 * CSS for a figure holding a diagram and its step list: the steps move beside a sticky diagram
 * only when the wide layout still fits next to them (so its labels keep the floor), otherwise
 * they sit below. Scope: an element with `data-diagram="<id>"` and `container-type: inline-size`,
 * holding `.dg-stage` > `[data-dg-sticky]` + `[data-dg-steps-list]`.
 */
export function stageCss(
  id: string,
  switchWidth: number,
  stepMode: "hover" | "scroll",
  opts: { column?: number; gap?: number; top?: number } = {},
): string {
  const column = opts.column ?? 300;
  const gap = opts.gap ?? 28;
  const top = opts.top ?? 84;
  const s = `[data-diagram="${id}"]`;
  const scroll =
    stepMode === "scroll"
      ? `${s} [data-dg-steps-list]{gap:18vh;padding:8vh 0 40vh}${s} [data-dg-step]{min-height:30vh}`
      : "";
  return `@container (min-width: ${switchWidth + column + gap}px){${s} .dg-stage{display:grid;grid-template-columns:minmax(0,1fr) ${column}px;gap:${gap}px;align-items:start}${s} [data-dg-sticky]{position:sticky;top:${top}px}${scroll}}`;
}
