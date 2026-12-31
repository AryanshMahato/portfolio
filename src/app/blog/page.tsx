import type { Metadata } from "next";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { JsonLd } from "@/components/seo/JsonLd";
import { Label } from "@/components/ui/Label";
import { NewTab } from "@/components/ui/NewTab";
import { blogPage, socials } from "@/content";
import { networkFor, trackAttrs } from "@/lib/analytics";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbs } from "@/lib/structured-data";

export const metadata: Metadata = pageMetadata({
  title: blogPage.metaTitle,
  description: blogPage.metaDescription,
  path: "/blog",
});

export default function BlogPage() {
  const old = socials.find((s) => s.id === "hashnode");
  return (
    <main>
      <JsonLd data={breadcrumbs([{ name: "Blog", path: "/blog" }])} />
      <section className="py-[clamp(56px,7vw,112px)]">
        <div className="wrap" data-reveal>
          <Label>{blogPage.eyebrow}</Label>
          <h1 className="mt-2.5 font-display text-[clamp(36px,4vw,68px)] font-bold leading-none tracking-[-0.035em]">
            {blogPage.title}
          </h1>
          <p className="mt-4 max-w-[560px] text-muted">{blogPage.intro}</p>
          {old ? (
            <p className="mt-2 max-w-[560px] text-muted">
              {blogPage.oldPosts}{" "}
              <a
                href={old.url}
                target="_blank"
                rel="noreferrer"
                {...trackAttrs("social-click", {
                  network: networkFor(old.url),
                })}
                className="font-mono text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {new URL(old.url).host}
                <span aria-hidden="true"> ↗</span>
                <NewTab />
              </a>
            </p>
          ) : null}
        </div>
      </section>
      <MotionRoot />
    </main>
  );
}
