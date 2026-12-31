import { monogramSvg } from "@/lib/monogram";

export const contentType = "image/svg+xml";

/** The browser tab icon: the AM monogram as SVG, sharp at every size. */
export default function Icon() {
  return new Response(monogramSvg(), {
    headers: { "Content-Type": contentType },
  });
}
