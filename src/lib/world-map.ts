/** Equirectangular map of latitudes 80 to -56, one map unit per degree. */
export const MAP = { width: 360, height: 136, latTop: 80, latBottom: -56 };

const RAD = Math.PI / 180;
const n1 = (v: number) => String(Math.round(v * 10) / 10);

/** [longitude, latitude] → [x, y] in map units. */
export function project(lon: number, lat: number): [number, number] {
  return [
    ((lon + 180) / 360) * MAP.width,
    ((MAP.latTop - lat) / (MAP.latTop - MAP.latBottom)) * MAP.height,
  ];
}

/** A quadratic curve between two map points, bowed upward from the midpoint. */
export function arcPath(from: [number, number], to: [number, number]): string {
  const [x0, y0] = from;
  const [x1, y1] = to;
  const lift = Math.max(14, 0.25 * Math.hypot(x1 - x0, y1 - y0));
  const cx = (x0 + x1) / 2;
  const cy = Math.max(2, (y0 + y1) / 2 - lift);
  return `M${n1(x0)} ${n1(y0)} Q${n1(cx)} ${n1(cy)} ${n1(x1)} ${n1(y1)}`;
}

/** [longitude, latitude] of the point where the sun is overhead (approximate, enough for a map). */
export function subsolar(at: Date): [number, number] {
  const hours =
    at.getUTCHours() + at.getUTCMinutes() / 60 + at.getUTCSeconds() / 3600;
  const startOfYear = Date.UTC(at.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((at.getTime() - startOfYear) / 86_400_000);
  const decl = -23.44 * Math.cos((2 * Math.PI * (dayOfYear + 10)) / 365);
  return [-(hours - 12) * 15, decl];
}

export function isNight(lon: number, lat: number, at: Date): boolean {
  const [sl, sd] = subsolar(at);
  return (
    Math.sin(lat * RAD) * Math.sin(sd * RAD) +
      Math.cos(lat * RAD) * Math.cos(sd * RAD) * Math.cos((lon - sl) * RAD) <
    0
  );
}

/** The night side as one closed polygon in map units (terminator sampled every 4 degrees). */
export function nightPath(at: Date): string {
  const [sl, raw] = subsolar(at);
  const decl = Math.abs(raw) < 0.1 ? (raw < 0 ? -0.1 : 0.1) : raw;
  const pts: string[] = [];
  for (let lon = -180; lon <= 180; lon += 4) {
    const lat =
      Math.atan(-Math.cos((lon - sl) * RAD) / Math.tan(decl * RAD)) / RAD;
    const clamped = Math.min(MAP.latTop, Math.max(MAP.latBottom, lat));
    const [x, y] = project(lon, clamped);
    pts.push(`${n1(x)} ${n1(y)}`);
  }
  // Sun south of the equator: the north is in night, so close along the top edge.
  const edge = decl < 0 ? 0 : MAP.height;
  return `M${pts.join("L")}L${MAP.width} ${edge}L0 ${edge}Z`;
}
