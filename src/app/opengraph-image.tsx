import { ImageResponse } from "next/og";
import { home, profile } from "@/content";
import { OG_SIZE, OgCard, ogFonts } from "./_og/card";

export const alt = `${profile.name}, ${profile.title}`;
export const size = OG_SIZE;
export const contentType = "image/png";

/** The site's link-preview image; every page without its own uses it. */
export default function Image() {
  return new ImageResponse(
    <OgCard
      eyebrow={home.ogEyebrow}
      title={profile.name}
      titleSize={96}
      line={profile.title}
      chips={home.dailyDrivers.slice(0, 5)}
    />,
    { ...size, fonts: ogFonts() },
  );
}
