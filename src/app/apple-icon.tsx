import { ImageResponse } from "next/og";
import { monogramDataUri } from "@/lib/monogram";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The phone home-screen icon: the same monogram rendered to a 180px PNG. */
export default function AppleIcon() {
  return new ImageResponse(
    // biome-ignore lint/performance/noImgElement: ImageResponse renders plain elements, not next/image
    <img
      src={monogramDataUri()}
      width={size.width}
      height={size.height}
      alt=""
    />,
    size,
  );
}
