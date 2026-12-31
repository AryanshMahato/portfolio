# Diagram text format

The reference for `.diagram` files, matching `src/parse.ts`.

## Basics

- One statement per line. A statement may continue over several lines while a `{ ... }` block or
  a quoted string is open.
- `//` starts a comment when it begins a line or follows whitespace, outside quotes (so URLs
  and `"a // b"` are safe).
- Ids: a letter or `_`, then letters, digits, `_` or `-` (`api`, `db-main`, `worker_2`).
- Strings are double-quoted. Inside one, `\"` is a quote and `\\` a backslash. A string may span
  lines; the line breaks are kept.
- Properties go in braces, separated by commas or line breaks: `{ shape: circle, r: 30 }`. A
  boolean property may be written alone (`{ highlightOnHover }` means `true`). Setting one twice
  is a warning; the last value wins.
- Numbers are plain (`1.5`, no units). Sizes are px before `scale`; times are seconds.
- The parser never throws: every problem comes back with its line and column.

## Statements

```
diagram "Title" { <diagram properties> }       // optional, at most one
node <id> "Label" { <node properties> }        // properties optional
<id> -> <id> "label" { <edge properties> }     // label and properties optional
group <id> "Label" { <member ids> } { gap: 40, layerGap: 60 }   // settings block optional
pin <id> at <col>, <row>
step "Title" { <ids> }
style <name> { stroke: <colour>, fill: <colour>, dash: "<pattern>" }
```

### Edges

| Form | Meaning |
|---|---|
| `a -> b` | directed, a to b |
| `a <- b` | directed, b to a |
| `a <-> b` | two lanes, one each way |
| `a -- b` | undirected: no arrow, no packets |

### Groups

Members are node or group ids (groups nest). A node or group belongs to one group at most. The
optional second block overrides `gap` and `layerGap` inside the group.

### Pins

`pin db at 3, 1` puts `db` in column 3 (its ELK layer), row 1 (its order in that column), counted
inside its own container (the diagram, or its group). Best effort: a pin ELK cannot honour is a
warning, not an error.

### Steps

Story steps, in file order. Ids must be nodes; a node may be in several steps.

## Diagram properties

| Property | Values | Default |
|---|---|---|
| `direction` | `right`, `down`, `left`, `up` | `right` |
| `phone` | same, for the narrow layout | `down` |
| `gap` | space between nodes in a column (0 or more) | `36` |
| `layerGap` | space between columns (0 or more) | `64` |
| `highlightOnHover` | `true`, `false`: default for every node | `false` |
| `hoverAt` | `right`, `left`, `top`, `bottom`: where hover notes appear | `right` |
| `hoverAnchor` | `node`, `cursor` | `node` |
| `labels` | edge labels: `hover`, `always`, `none` | `hover` |
| `steps` | story steps: `hover`, `scroll` | `hover` |
| `width` | largest render width in px, or `full` | none |
| `scale` | multiplies every size | `1` |
| `font`, `fontSize`, `fontWeight`, `fontStyle` | node label font | host default |
| `labelFont`, `labelSize`, `labelWeight`, `labelStyle` | edge label font | host default |
| `groupFont`, `groupSize`, `groupWeight`, `groupStyle` | group label font | host default |
| `noteFont`, `noteSize`, `noteWeight`, `noteStyle` | hover note font | host CSS |

Fonts are names from the host config (`mono`, `sans` on this site); `fontStyle` is `normal` or
`italic`.

## Node properties

| Property | Values |
|---|---|
| `shape` | `rectangle` (default), `square`, `circle`, `triangle`, `cylinder` |
| `w`, `h` | rectangle, triangle and cylinder size |
| `size` | square side |
| `r` | circle radius |
| `radius` | corner radius (rectangle, square; 0 or more; default 6) |
| `cap` | cylinder end height |
| `point` | triangle direction: `up`, `down`, `left`, `right` |
| `image` | `"<ref> <place>"`: a URL or path, or `logo:<slug>` from the host; place `left` (default), `right`, `top`, `bottom`, `background` |
| `imageSize` | image size |
| `style` | `default`, `accent`, `muted`, `external`, or a `style` you declared |
| `hover` | the hover note text |
| `highlightOnHover`, `hoverAt`, `hoverAnchor` | override the diagram's |
| `font`, `fontSize`, `fontWeight`, `fontStyle` | override the diagram's |

Unset sizes are fitted to the label. A background image is clipped to the shape and drawn faint
under the label.

## Edge properties

| Property | Values | Default |
|---|---|---|
| `flow` | `stream` (a few evenly spaced dots), `request` (one dot out, one back), `event` (one pulse, then a pause), `none` | `request`; `none` for `--` |
| `speed` | seconds per trip, a plain number (`1.6`, not `1.6s`) | by flow |
| `count` | dots on a `stream` | `4` |
| `color` | packet colour | `accent` |
| `labelFont`, `labelSize`, `labelWeight`, `labelStyle` | override the diagram's | |

## Colours and dashes

Colours (`color`, and a style's `stroke` and `fill`) are a theme name (`accent`, `accent2`, `fg`,
`muted`), a hex value (`"#c6f24e"`), a CSS colour name, or a colour function (`rgb()`, `hsl()`,
`oklch()`, `color-mix()`, `var()`). Quote values that contain `#` or spaces. A dash is numbers
separated by spaces or commas (`"5 4"`). Anything else is an error.

## Example

```
diagram "Order pipeline" { direction: right, labels: hover, steps: scroll }

node web  "Storefront"  { image: "logo:react left", hover: "The shop's web app" }
node api  "API gateway" { shape: square, size: 72 }
node jobs "Workers"     { style: hot }
node db   "Orders"      { shape: cylinder, image: "logo:postgresql top" }

style hot { stroke: accent, dash: "5 4" }
group back "Backend" { api, jobs }

web -> api "checkout"
api -> jobs "enqueue" { flow: event }
jobs -> db { flow: stream, count: 3, speed: 2 }
api -- db

pin db at 3, 1
step "Order" { web, api }
step "Fulfil" { jobs, db }
```
