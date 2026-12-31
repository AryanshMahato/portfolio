import { ImageResponse } from "next/og";
import { monogramDataUri } from "@/lib/monogram";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** A raster tab icon for browsers without SVG favicons (Safari before 26). */
export default function PngIcon() {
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
