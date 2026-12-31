export type Shape = "rectangle" | "square" | "circle" | "triangle" | "cylinder";
export type Placement = "left" | "right" | "top" | "bottom" | "background";
export type Flow = "stream" | "request" | "event" | "none";
export type Direction = "right" | "down" | "left" | "up";
export type Side = "right" | "left" | "top" | "bottom";
export type Anchor = "node" | "cursor";

export interface FontSpec {
  font?: string;
  size?: number;
  weight?: number;
  style?: "normal" | "italic";
}

export interface NodeDef {
  id: string;
  label: string;
  line: number;
  shape: Shape;
  w?: number;
  h?: number;
  size?: number;
  r?: number;
  radius?: number;
  cap?: number;
  point?: "up" | "down" | "left" | "right";
  image?: { ref: string; place: Placement; size?: number };
  style?: string;
  hover?: string;
  highlightOnHover?: boolean;
  hoverAt?: Side;
  hoverAnchor?: Anchor;
  font: FontSpec;
}

export interface EdgeDef {
  from: string;
  to: string;
  label?: string;
  line: number;
  kind: "directed" | "undirected" | "twoWay";
  flow: Flow;
  speed?: number;
  count?: number;
  color?: string;
  font: FontSpec;
}

export interface GroupDef {
  id: string;
  label: string;
  members: string[];
  gap?: number;
  layerGap?: number;
  line: number;
}

export interface StepDef {
  title: string;
  ids: string[];
  line: number;
}

export interface PinDef {
  id: string;
  col: number;
  row: number;
  line: number;
}

export interface StyleDef {
  name: string;
  stroke?: string;
  fill?: string;
  dash?: string;
  line: number;
}

export interface Settings {
  title: string;
  /** Line of the `diagram` block, for diagnostics about its settings (1 when there is none). */
  line?: number;
  direction: Direction;
  phone: Direction;
  gap: number;
  layerGap: number;
  highlightOnHover: boolean;
  hoverAt: Side;
  hoverAnchor: Anchor;
  labels: "hover" | "always" | "none";
  steps: "hover" | "scroll";
  width?: number | "full";
  scale: number;
  nodeFont: FontSpec;
  labelFont: FontSpec;
  groupFont: FontSpec;
  noteFont: FontSpec;
}

export interface Model {
  settings: Settings;
  nodes: NodeDef[];
  edges: EdgeDef[];
  groups: GroupDef[];
  steps: StepDef[];
  pins: PinDef[];
  styles: StyleDef[];
}

export interface Diagnostic {
  line: number;
  column: number;
  message: string;
  severity: "error" | "warning";
}
