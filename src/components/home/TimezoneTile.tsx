import { cacheLife } from "next/cache";
import { home } from "@/content";
import { type PanelCopy, panelCopy, time12 } from "@/lib/timezone-copy";
import { WORLD_DOTS } from "@/lib/world-dots";
import { arcPath, MAP, project } from "@/lib/world-map";
import { TimezoneEnhancer } from "./TimezoneEnhancer";

/** Each region's panel in its reference zone. The client recomputes on load (DST, own zone). */
async function serverPanels(): Promise<Record<string, PanelCopy>> {
  "use cache";
  cacheLife("days");
  const t = home.timezone;
  const at = new Date();
  return Object.fromEntries(
    t.regions.map((r) => [
      r.key,
      panelCopy({ region: r, tz: r.tz, own: false, at, t }),
    ]),
  );
}

const pct = (m: number) => `${(m / 1440) * 100}%`;
const TICKS = [0, 360, 720, 1080];

/**
 * The home timezone tile: a dotted world map and, per region, when the owner's hours meet the
 * visitor's working day. Without JavaScript every region is listed; the enhancer turns the list
 * into tabs that open on the visitor's own region.
 */
export async function TimezoneTile() {
  const t = home.timezone;
  const panels = await serverPanels();
  const [hx, hy] = project(...t.home.at);
  return (
    <div data-tz className="tz">
      <svg
        data-tz-map
        viewBox={`0 0 ${MAP.width} ${MAP.height}`}
        aria-hidden="true"
        className="tz-map"
      >
        <defs>
          <clipPath id="tz-night-clip">
            <path data-tz-night d="" />
          </clipPath>
          {/* Sent once; both layers draw it (unstyled here so each <use> styles it). */}
          <path id="tz-dots-shape" d={WORLD_DOTS} />
        </defs>
        <use href="#tz-dots-shape" className="tz-dots" />
        <use
          href="#tz-dots-shape"
          className="tz-dots tz-dots-night"
          clipPath="url(#tz-night-clip)"
        />
        {t.regions.map((r, i) => {
          const [x, y] = project(...r.at);
          return (
            <g key={r.key} data-selected={i === 0 ? "" : undefined}>
              <path
                data-tz-arc={r.key}
                d={arcPath([hx, hy], [x, y])}
                className="tz-arc"
              />
              <circle
                data-tz-point={r.key}
                cx={x}
                cy={y}
                r={3}
                className="tz-point"
              />
              <text x={x + 5} y={y - 4} className="tz-maplabel">
                {r.key}
              </text>
            </g>
          );
        })}
        <circle cx={hx} cy={hy} r={4} className="tz-pulse" />
        <circle data-tz-home cx={hx} cy={hy} r={3.5} className="tz-home" />
        <text x={hx + 7} y={hy + 12} className="tz-maplabel tz-homelabel">
          {t.home.label}
        </text>
      </svg>
      <div
        role="tablist"
        aria-label={t.copy.tabs}
        data-tz-tabs
        className="tz-tabs"
      >
        {t.regions.map((r, i) => (
          <button
            key={r.key}
            type="button"
            role="tab"
            id={`tz-tab-${r.key}`}
            data-tz-tab={r.key}
            aria-controls={`tz-panel-${r.key}`}
            aria-selected={i === 0}
            tabIndex={i === 0 ? 0 : -1}
          >
            {r.key}
          </button>
        ))}
      </div>
      {t.regions.map((r, i) => {
        const p = panels[r.key];
        return (
          <section
            key={r.key}
            id={`tz-panel-${r.key}`}
            aria-labelledby={`tz-name-${r.key}`}
            data-tz-panel={r.key}
            data-tz-active={i === 0 ? "" : undefined}
            className="tz-panel"
          >
            <h3 id={`tz-name-${r.key}`} data-tz-name className="tz-name">
              {r.key}
            </h3>
            <p className="tz-lead">{t.copy.lead}</p>
            <p data-tz-when className="tz-when">
              {p.when}
            </p>
            <p data-tz-hours className="tz-hours">
              {p.hours}
            </p>
            <div data-tz-bar className="tz-bar">
              <span
                data-tz-work
                className="tz-work"
                style={{
                  left: pct(p.workday.start),
                  width: pct(p.workday.end - p.workday.start),
                }}
              />
              {p.windows.map((w) => (
                <span
                  key={w.start}
                  data-tz-seg-server
                  className="tz-seg"
                  style={{ left: pct(w.start), width: pct(w.end - w.start) }}
                />
              ))}
              {/* Owned by the enhancer (React renders no children here): live segments and the now tick. */}
              <span data-tz-live className="tz-live" />
            </div>
            <div className="tz-ticks" aria-hidden="true">
              {TICKS.map((m) => (
                <span key={m} style={{ left: pct(m) }}>
                  {time12(m)}
                </span>
              ))}
            </div>
            <p data-tz-mine className="tz-mine">
              {p.mine}
            </p>
          </section>
        );
      })}
      <TimezoneEnhancer t={t} />
    </div>
  );
}
