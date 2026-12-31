import { buildUsesSprite } from "@/icons/sprite";

export function GET() {
  return new Response(buildUsesSprite(), {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
