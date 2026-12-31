import { jsonLdHtml } from "@/lib/structured-data";

/** Structured data for search engines and agents, server-rendered into the HTML. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON from content, `<` escaped by jsonLdHtml
      dangerouslySetInnerHTML={{ __html: jsonLdHtml(data) }}
    />
  );
}
