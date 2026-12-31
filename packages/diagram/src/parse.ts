import type {
  Diagnostic,
  EdgeDef,
  FontSpec,
  GroupDef,
  Model,
  NodeDef,
  PinDef,
  Settings,
  StepDef,
  StyleDef,
} from "./types";

const ID = "[A-Za-z_][\\w-]*";
const SHAPES = ["rectangle", "square", "circle", "triangle", "cylinder"];
const PLACES = ["left", "right", "top", "bottom", "background"];
const DIRECTIONS = ["right", "down", "left", "up"];
const SIDES = ["right", "left", "top", "bottom"];
const ANCHORS = ["node", "cursor"];
const FLOWS = ["stream", "request", "event", "none"];
const FONT_STYLES = ["normal", "italic"];

type Value = string | number | boolean;
type Kind = "number" | "boolean" | "string" | "width" | { oneOf: string[] };

const FONT_KEYS = (prefix: string, sizeKey: string): Record<string, Kind> => ({
  [`${prefix}Font`]: "string",
  [sizeKey]: "number",
  [`${prefix}Weight`]: "number",
  [`${prefix}Style`]: { oneOf: FONT_STYLES },
});

const DIAGRAM_KEYS: Record<string, Kind> = {
  direction: { oneOf: DIRECTIONS },
  phone: { oneOf: DIRECTIONS },
  gap: "number",
  layerGap: "number",
  highlightOnHover: "boolean",
  hoverAt: { oneOf: SIDES },
  hoverAnchor: { oneOf: ANCHORS },
  labels: { oneOf: ["hover", "always", "none"] },
  steps: { oneOf: ["hover", "scroll"] },
  width: "width",
  scale: "number",
  font: "string",
  fontSize: "number",
  fontWeight: "number",
  fontStyle: { oneOf: FONT_STYLES },
  ...FONT_KEYS("label", "labelSize"),
  ...FONT_KEYS("group", "groupSize"),
  ...FONT_KEYS("note", "noteSize"),
};

const NODE_KEYS: Record<string, Kind> = {
  shape: { oneOf: SHAPES },
  w: "number",
  h: "number",
  size: "number",
  r: "number",
  radius: "number",
  cap: "number",
  point: { oneOf: ["up", "down", "left", "right"] },
  image: "string",
  imageSize: "number",
  style: "string",
  hover: "string",
  highlightOnHover: "boolean",
  hoverAt: { oneOf: SIDES },
  hoverAnchor: { oneOf: ANCHORS },
  font: "string",
  fontSize: "number",
  fontWeight: "number",
  fontStyle: { oneOf: FONT_STYLES },
};

const EDGE_KEYS: Record<string, Kind> = {
  flow: { oneOf: FLOWS },
  speed: "number",
  count: "number",
  color: "string",
  ...FONT_KEYS("label", "labelSize"),
};

const GROUP_KEYS: Record<string, Kind> = { gap: "number", layerGap: "number" };
const STYLE_KEYS: Record<string, Kind> = {
  stroke: "string",
  fill: "string",
  dash: "string",
};

type Statement = { text: string; line: number };

/** Number properties that must be above zero; gap, layerGap and radius may be zero. */
const NON_NEGATIVE = new Set(["gap", "layerGap", "radius"]);

/** A quoted string with `\"` and `\\` escapes; group 1 is the raw inside. */
const STR = '"((?:[^"\\\\]|\\\\.)*)"';
const unquote = (s: string) => s.replace(/\\(.)/g, "$1");

/**
 * Removes a `//` comment that starts the line or follows whitespace, outside quotes. `quoted`
 * says whether the line starts inside a string (one that began on an earlier line); the result
 * says whether it ends inside one.
 */
function stripComment(
  line: string,
  quoted = false,
): { text: string; quoted: boolean } {
  let q = quoted;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q && ch === "\\") i++;
    else if (ch === '"') q = !q;
    else if (
      !q &&
      ch === "/" &&
      line[i + 1] === "/" &&
      (i === 0 || /\s/.test(line[i - 1]))
    )
      return { text: line.slice(0, i), quoted: false };
  }
  return { text: line, quoted: q };
}

/** Splits on top-level commas and newlines, keeping quoted text (escapes included) whole. */
function splitList(text: string): string[] {
  const out: string[] = [];
  let quoted = false;
  let cur = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted && ch === "\\") {
      cur += ch + (text[i + 1] ?? "");
      i++;
      continue;
    }
    if (ch === '"') quoted = !quoted;
    if (!quoted && (ch === "," || ch === "\n")) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
  return d[a.length][b.length];
}

export function defaultSettings(): Settings {
  return {
    title: "",
    direction: "right",
    phone: "down",
    gap: 36,
    layerGap: 64,
    highlightOnHover: false,
    hoverAt: "right",
    hoverAnchor: "node",
    labels: "hover",
    steps: "hover",
    scale: 1,
    nodeFont: {},
    labelFont: {},
    groupFont: {},
    noteFont: {},
  };
}

/** Parses diagram text into a model. Never throws: every problem is a diagnostic with its line. */
export function parse(source: string): {
  model: Model;
  diagnostics: Diagnostic[];
} {
  const diagnostics: Diagnostic[] = [];
  const model: Model = {
    settings: defaultSettings(),
    nodes: [],
    edges: [],
    groups: [],
    steps: [],
    pins: [],
    styles: [],
  };
  const error = (line: number, message: string, column = 1) =>
    diagnostics.push({ line, column, message, severity: "error" });

  // Strip comments and join lines into statements: a statement ends at a line end outside any
  // string with balanced braces. Quote state carries across lines, so a string may span lines.
  const lines: string[] = [];
  const statements: Statement[] = [];
  let buf: string[] = [];
  let start = 0;
  let depth = 0;
  let quoted = false;
  source.split(/\r?\n/).forEach((raw, i) => {
    const startsQuoted = quoted;
    const { text: l, quoted: endsQuoted } = stripComment(raw, quoted);
    lines.push(l);
    if (!buf.length && !l.trim()) return;
    if (!buf.length) start = i + 1;
    buf.push(l);
    let q = startsQuoted;
    for (let j = 0; j < l.length; j++) {
      const ch = l[j];
      if (q && ch === "\\") j++;
      else if (ch === '"') q = !q;
      else if (!q && ch === "{") depth++;
      else if (!q && ch === "}") depth--;
    }
    quoted = endsQuoted;
    if (depth <= 0 && !quoted) {
      statements.push({ text: buf.join("\n").trim(), line: start });
      buf = [];
      depth = 0;
    }
  });
  if (buf.length)
    error(
      start,
      quoted
        ? `missing closing quote in the statement starting on line ${start}`
        : `missing } for the statement starting on line ${start}`,
    );

  /** Line and column of `needle` inside a statement, for precise diagnostics. */
  const at = (st: Statement, needle: string): [number, number] => {
    const i = st.text.indexOf(needle);
    if (i < 0) return [st.line, 1];
    const before = st.text.slice(0, i).split("\n");
    return [
      st.line + before.length - 1,
      before.length === 1
        ? (lines[st.line - 1]?.indexOf(st.text.slice(0, 1)) ?? 0) + i + 1
        : before[before.length - 1].length + 1,
    ];
  };

  const props = (
    st: Statement,
    body: string | undefined,
    keys: Record<string, Kind>,
  ): Record<string, Value> => {
    const out: Record<string, Value> = {};
    for (const part of splitList(body ?? "")) {
      const m = part.match(/^([A-Za-z][\w-]*)\s*(?::\s*([\s\S]+))?$/);
      const key = m?.[1] ?? part;
      const kind = keys[key];
      if (kind && key in out) {
        const [l, c] = at(st, part);
        diagnostics.push({
          line: l,
          column: c,
          severity: "warning",
          message: `"${key}" is set twice; the last value wins`,
        });
      }
      if (!m || !kind) {
        const [l, c] = at(st, part);
        error(l, `unknown property "${key}"`, c);
        continue;
      }
      const raw = m[2]?.trim();
      if (raw === undefined) {
        if (kind === "boolean") out[key] = true;
        else {
          const [l, c] = at(st, part);
          error(l, `property "${key}" needs a value`, c);
        }
        continue;
      }
      const text = new RegExp(`^${STR}$`).test(raw)
        ? unquote(raw.slice(1, -1))
        : raw;
      const num = /^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : undefined;
      let value: Value | undefined;
      if (kind === "number") value = num;
      else if (kind === "boolean")
        value = raw === "true" ? true : raw === "false" ? false : undefined;
      else if (kind === "width") value = raw === "full" ? "full" : num;
      else if (kind === "string") value = text;
      else value = kind.oneOf.includes(raw) ? raw : undefined;
      if (value === undefined) {
        const [l, c] = at(st, part);
        if (key === "shape") error(l, `unknown shape "${raw}"`, c);
        else error(l, `bad value "${raw}" for "${key}"`, c);
        continue;
      }
      if (
        typeof value === "number" &&
        (NON_NEGATIVE.has(key) ? value < 0 : value <= 0)
      ) {
        const [l, c] = at(st, part);
        error(
          l,
          `"${key}" must be ${NON_NEGATIVE.has(key) ? "0 or more" : "greater than 0"}`,
          c,
        );
        continue;
      }
      out[key] = value;
    }
    return out;
  };

  const font = (p: Record<string, Value>, prefix: string): FontSpec => {
    const f: FontSpec = {};
    const fam = p[prefix === "" ? "font" : `${prefix}Font`];
    const size = p[prefix === "" ? "fontSize" : `${prefix}Size`];
    const weight = p[prefix === "" ? "fontWeight" : `${prefix}Weight`];
    const style = p[prefix === "" ? "fontStyle" : `${prefix}Style`];
    if (typeof fam === "string") f.font = fam;
    if (typeof size === "number") f.size = size;
    if (typeof weight === "number") f.weight = weight;
    if (style === "normal" || style === "italic") f.style = style;
    return f;
  };

  const RE = {
    diagram: new RegExp(`^diagram\\s+${STR}\\s*(?:\\{([\\s\\S]*)\\})?$`),
    node: new RegExp(`^node\\s+(${ID})\\s+${STR}\\s*(?:\\{([\\s\\S]*)\\})?$`),
    group: new RegExp(
      `^group\\s+(${ID})\\s+${STR}\\s*\\{([^{}]*)\\}\\s*(?:\\{([^{}]*)\\})?$`,
    ),
    step: new RegExp(`^step\\s+${STR}\\s*\\{([^{}]*)\\}$`),
    pin: new RegExp(`^pin\\s+(${ID})\\s+at\\s+(\\d+)\\s*,\\s*(\\d+)$`),
    style: new RegExp(`^style\\s+(${ID})\\s*\\{([\\s\\S]*)\\}$`),
    edge: new RegExp(
      `^(${ID})\\s*(<->|->|<-|--)\\s*(${ID})\\s*(?:${STR})?\\s*(?:\\{([\\s\\S]*)\\})?$`,
    ),
  };

  let seenDiagram = false;
  for (const st of statements) {
    const which = (Object.keys(RE) as (keyof typeof RE)[]).find((k) =>
      RE[k].test(st.text),
    );
    const m = which ? (st.text.match(RE[which]) as RegExpMatchArray) : null;
    if (m && which === "diagram") {
      if (seenDiagram) error(st.line, "only one diagram block is allowed");
      seenDiagram = true;
      const p = props(st, m[2], DIAGRAM_KEYS);
      const s = model.settings;
      s.title = unquote(m[1]);
      s.line = st.line;
      for (const k of [
        "direction",
        "phone",
        "gap",
        "layerGap",
        "highlightOnHover",
        "hoverAt",
        "hoverAnchor",
        "labels",
        "steps",
        "width",
        "scale",
      ] as const)
        if (p[k] !== undefined)
          (s as unknown as Record<string, Value>)[k] = p[k];
      s.nodeFont = font(p, "");
      s.labelFont = font(p, "label");
      s.groupFont = font(p, "group");
      s.noteFont = font(p, "note");
    } else if (m && which === "node") {
      const p = props(st, m[3], NODE_KEYS);
      const node: NodeDef = {
        id: m[1],
        label: unquote(m[2]),
        line: st.line,
        shape: (p.shape as NodeDef["shape"]) ?? "rectangle",
        font: font(p, ""),
      };
      for (const k of ["w", "h", "size", "r", "radius", "cap"] as const)
        if (typeof p[k] === "number") node[k] = p[k] as number;
      if (p.point) node.point = p.point as NodeDef["point"];
      if (typeof p.style === "string") node.style = p.style;
      if (typeof p.hover === "string") node.hover = p.hover;
      if (typeof p.highlightOnHover === "boolean")
        node.highlightOnHover = p.highlightOnHover;
      if (p.hoverAt) node.hoverAt = p.hoverAt as NodeDef["hoverAt"];
      if (p.hoverAnchor)
        node.hoverAnchor = p.hoverAnchor as NodeDef["hoverAnchor"];
      if (typeof p.image === "string") {
        const [ref, place = "left", extra] = p.image.split(/\s+/);
        if (!PLACES.includes(place) || extra) {
          const [l, c] = at(st, p.image);
          error(
            l,
            `bad image placement "${place}" (use ${PLACES.join(", ")})`,
            c,
          );
        } else
          node.image = {
            ref,
            place: place as NonNullable<NodeDef["image"]>["place"],
            ...(typeof p.imageSize === "number" ? { size: p.imageSize } : {}),
          };
      }
      model.nodes.push(node);
    } else if (m && which === "group") {
      const p = props(st, m[4], GROUP_KEYS);
      const g: GroupDef = {
        id: m[1],
        label: unquote(m[2]),
        members: splitList(m[3]),
        line: st.line,
      };
      if (typeof p.gap === "number") g.gap = p.gap;
      if (typeof p.layerGap === "number") g.layerGap = p.layerGap;
      model.groups.push(g);
    } else if (m && which === "step") {
      const s: StepDef = {
        title: unquote(m[1]),
        ids: splitList(m[2]),
        line: st.line,
      };
      model.steps.push(s);
    } else if (m && which === "pin") {
      const pin: PinDef = { id: m[1], col: +m[2], row: +m[3], line: st.line };
      model.pins.push(pin);
    } else if (m && which === "style") {
      const p = props(st, m[2], STYLE_KEYS);
      const s: StyleDef = { name: m[1], line: st.line };
      for (const k of ["stroke", "fill", "dash"] as const)
        if (typeof p[k] === "string") s[k] = p[k] as string;
      model.styles.push(s);
    } else if (m && which === "edge") {
      const [, a, op, b, label, body] = m;
      const p = props(st, body, EDGE_KEYS);
      const kind =
        op === "--" ? "undirected" : op === "<->" ? "twoWay" : "directed";
      const [from, to] = op === "<-" ? [b, a] : [a, b];
      const e: EdgeDef = {
        from,
        to,
        line: st.line,
        kind,
        flow:
          (p.flow as EdgeDef["flow"]) ??
          (kind === "undirected" ? "none" : "request"),
        font: font(p, "label"),
      };
      if (label !== undefined) e.label = unquote(label);
      if (typeof p.speed === "number") e.speed = p.speed;
      if (typeof p.count === "number") e.count = p.count;
      if (typeof p.color === "string") e.color = p.color;
      model.edges.push(e);
    } else {
      error(st.line, `could not read "${st.text.split("\n")[0].trim()}"`);
    }
  }

  // Cross-references.
  const nodeIds = new Set<string>();
  for (const n of model.nodes) {
    if (nodeIds.has(n.id)) error(n.line, `duplicate node id "${n.id}"`);
    nodeIds.add(n.id);
  }
  const dupes = <T>(
    items: T[],
    key: (x: T) => string,
    line: (x: T) => number,
    what: string,
  ) => {
    const seen = new Set<string>();
    for (const x of items) {
      if (seen.has(key(x))) error(line(x), `${what} "${key(x)}"`);
      seen.add(key(x));
    }
  };
  dupes(
    model.groups,
    (g) => g.id,
    (g) => g.line,
    "duplicate group id",
  );
  dupes(
    model.styles,
    (x) => x.name,
    (x) => x.line,
    "duplicate style",
  );
  dupes(
    model.steps,
    (x) => x.title,
    (x) => x.line,
    "duplicate step",
  );
  const groupIds = new Set(model.groups.map((g) => g.id));
  const known = [...nodeIds, ...groupIds];
  const unknown = (line: number, id: string, pool: string[]) => {
    const near = pool
      .map((k) => ({ k, d: distance(k, id) }))
      .filter((x) => x.d <= 2)
      .sort((a, b) => a.d - b.d)[0]?.k;
    error(
      line,
      `unknown node "${id}"${near ? ` (did you mean "${near}"?)` : ""}`,
    );
  };
  for (const e of model.edges) {
    for (const id of [e.from, e.to])
      if (!nodeIds.has(id)) unknown(e.line, id, [...nodeIds]);
    if (e.from === e.to)
      error(e.line, `"${e.from} ${e.from}" connects a node to itself`);
  }
  const owner = new Map<string, string>();
  for (const g of model.groups) {
    if (nodeIds.has(g.id))
      error(g.line, `group id "${g.id}" is already a node id`);
    for (const id of g.members) {
      if (!nodeIds.has(id) && !groupIds.has(id)) unknown(g.line, id, known);
      else if (id === g.id) error(g.line, `group "${g.id}" contains itself`);
      const prev = owner.get(id);
      if (prev && prev !== g.id)
        error(g.line, `node "${id}" is in two groups: ${prev} and ${g.id}`);
      owner.set(id, g.id);
    }
  }
  // Group cycles (a inside b inside a) would make layout recurse forever.
  for (const g of model.groups) {
    const seen = new Set<string>([g.id]);
    let cur = owner.get(g.id);
    while (cur) {
      if (seen.has(cur)) {
        error(g.line, `groups "${g.id}" and "${cur}" contain each other`);
        break;
      }
      seen.add(cur);
      cur = owner.get(cur);
    }
  }
  for (const s of model.steps)
    for (const id of s.ids)
      if (!nodeIds.has(id)) unknown(s.line, id, [...nodeIds]);
  for (const p of model.pins)
    if (!nodeIds.has(p.id)) unknown(p.line, p.id, [...nodeIds]);

  if (model.nodes.length === 0) error(1, "the diagram has no nodes");
  return { model, diagnostics };
}
