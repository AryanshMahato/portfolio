// Pure SVG helpers for scripts/vendor-uses-logos.ts, kept here so Vitest covers them.

const ATTR = (name: string) =>
  new RegExp(`\\s(${name})=("[^"]*"|'[^']*')`, "g");

/** Top-level child elements of an SVG's inner markup, as source strings. */
export function topLevelElements(inner: string): string[] {
  const out: string[] = [];
  const re = /<([a-zA-Z]+)\b[^>]*?(\/>|>)/g;
  let m: RegExpExecArray | null = re.exec(inner);
  while (m) {
    const [open, tag, end] = m;
    if (end === "/>") {
      out.push(open);
      re.lastIndex = m.index + open.length;
    } else {
      // Find the matching close tag, counting nested tags of the same name.
      let depth = 1;
      const tagRe = new RegExp(`<(/?)${tag}\\b[^>]*?(/?)>`, "g");
      tagRe.lastIndex = m.index + open.length;
      let t: RegExpExecArray | null = tagRe.exec(inner);
      while (t && depth > 0) {
        if (t[1]) depth--;
        else if (!t[2]) depth++;
        if (depth > 0) t = tagRe.exec(inner);
      }
      const close = t ? t.index + t[0].length : inner.length;
      out.push(inner.slice(m.index, close));
      re.lastIndex = close;
    }
    m = re.exec(inner);
  }
  return out;
}

/** The top-level elements `drop` does not match. Throws when `drop` matches nothing (stale rule). */
export function keepElements(
  inner: string,
  drop?: (element: string) => boolean,
): string[] {
  const all = topLevelElements(inner);
  if (!drop) return all;
  const kept = all.filter((el) => !drop(el));
  if (kept.length === all.length)
    throw new Error("drop rule matched nothing: the source file changed");
  return kept;
}

/**
 * One element tree made single-colour: colours, ids, classes, styles, masks and filters go, so
 * fills inherit currentColor. Stroke-only artwork (fill="none") keeps its stroke, recoloured to
 * currentColor; strokes on filled shapes go.
 */
export function cleanSvg(markup: string): string {
  return markup
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(title|desc|metadata|style|defs)\b[\s\S]*?<\/\1>/g, "")
    .replace(
      ATTR(
        "id|class|style|xmlns(?::\\w+)?|version|clip-path|clip-rule|mask|filter",
      ),
      "",
    )
    .replace(/<[a-zA-Z]+\b[^>]*>/g, (tag) => {
      const unfilled = /\sfill=("none"|'none')/.test(tag);
      const t = tag.replace(ATTR("fill"), (a, _n, v) =>
        /^["']none["']$/.test(v) ? a : "",
      );
      return unfilled
        ? t.replace(ATTR("stroke"), (a, _n, v) =>
            /^["']none["']$/.test(v) ? a : ' stroke="currentColor"',
          )
        : t.replace(ATTR("stroke|stroke-width"), "");
    })
    .replace(/\s+/g, " ")
    .replace(/>\s+</g, "><")
    .trim();
}
