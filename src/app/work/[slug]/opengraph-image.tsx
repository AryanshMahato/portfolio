import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { profile } from "@/content";
import { flagships } from "@/lib/projects";
import { formatResumePeriod } from "@/lib/resume";
import { OG_SIZE, OgCard, ogFonts } from "../../_og/card";

export const alt = `Case study by ${profile.name}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return flagships().map((p) => ({ slug: p.slug }));
}

/** A case study's link-preview image: its title, summary, employer and period. */
export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = flagships().find((f) => f.slug === slug);
  if (!p?.caseStudy) notFound();
  const { start, end } = p.caseStudy.period;
  return new ImageResponse(
    <OgCard
      eyebrow="// case study"
      title={p.title}
      titleSize={76}
      line={p.summary}
      footer={`${p.org} · ${formatResumePeriod(start, end)}`}
    />,
    { ...size, fonts: ogFonts() },
  );
}
