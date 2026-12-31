import { readFileSync } from "node:fs";
import { join } from "node:path";
import { profile } from "@/content";
import { monogramDataUri } from "@/lib/monogram";
import { siteHost } from "@/lib/profile";

/** Link-preview image size: the 1.91:1 frame every network crops to. */
export const OG_SIZE = { width: 1200, height: 630 };

// The dark theme (src/app/globals.css).
const C = {
  bg: "#080b10",
  panel: "#0d121a",
  fg: "#e8eef6",
  muted: "rgba(232, 238, 246, 0.66)",
  line: "rgba(148, 180, 220, 0.2)",
  grid: "rgba(148, 180, 220, 0.07)",
  accent: "#c6f24e",
};

// Read synchronously: an async file read would stop Next from prerendering the image.
const font = (file: string) =>
  readFileSync(join(process.cwd(), "src/app/_og/fonts", file));

/** The vendored fonts, read at build (fetching them would tie the build to the network). */
export function ogFonts() {
  const [display, sans, mono] = [
    font("InterTight-700.ttf"),
    font("IBMPlexSans-400.ttf"),
    font("IBMPlexMono-500.ttf"),
  ];
  return [
    {
      name: "Inter Tight",
      data: display,
      weight: 700 as const,
      style: "normal" as const,
    },
    {
      name: "IBM Plex Sans",
      data: sans,
      weight: 400 as const,
      style: "normal" as const,
    },
    {
      name: "IBM Plex Mono",
      data: mono,
      weight: 500 as const,
      style: "normal" as const,
    },
  ];
}

/** One preview card: monogram and eyebrow, a large title, a line or chips, and the site. */
export function OgCard({
  eyebrow,
  title,
  titleSize,
  line,
  chips,
  footer,
}: {
  eyebrow: string;
  title: string;
  titleSize: number;
  line?: string;
  chips?: string[];
  footer?: string;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        backgroundColor: C.bg,
        backgroundImage: `linear-gradient(${C.grid} 1px, transparent 1px), linear-gradient(90deg, ${C.grid} 1px, transparent 1px)`,
        backgroundSize: "48px 48px",
        color: C.fg,
        fontFamily: "IBM Plex Sans",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        {/* biome-ignore lint/performance/noImgElement: ImageResponse renders plain elements, not next/image */}
        <img src={monogramDataUri()} width={64} height={64} alt="" />
        <div
          style={{
            display: "flex",
            fontFamily: "IBM Plex Mono",
            fontSize: 26,
            color: C.accent,
          }}
        >
          {eyebrow}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            display: "block",
            fontFamily: "Inter Tight",
            fontSize: titleSize,
            lineHeight: 1.05,
            letterSpacing: "-0.02em",
            lineClamp: 2,
          }}
        >
          {title}
        </div>
        {line ? (
          <div
            style={{
              display: "block",
              fontSize: 32,
              lineHeight: 1.35,
              color: C.muted,
              lineClamp: 2,
            }}
          >
            {line}
          </div>
        ) : null}
        {chips?.length ? (
          <div style={{ display: "flex", gap: 14, marginTop: 8 }}>
            {chips.map((c) => (
              <div
                key={c}
                style={{
                  display: "flex",
                  padding: "8px 18px",
                  border: `1.5px solid ${C.line}`,
                  backgroundColor: C.panel,
                  fontFamily: "IBM Plex Mono",
                  fontSize: 24,
                  color: C.fg,
                }}
              >
                {c}
              </div>
            ))}
          </div>
        ) : null}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: "IBM Plex Mono",
          fontSize: 24,
          color: C.muted,
        }}
      >
        <div style={{ display: "flex", color: C.fg }}>{siteHost(profile)}</div>
        {footer ? <div style={{ display: "flex" }}>{footer}</div> : null}
      </div>
    </div>
  );
}
