import type { Metadata } from "next";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { JsonLd } from "@/components/seo/JsonLd";
import { Label } from "@/components/ui/Label";
import { NewTab } from "@/components/ui/NewTab";
import { UsesLogo } from "@/components/uses/UsesLogo";
import { type UsesItem, uses, usesPage } from "@/content";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbs } from "@/lib/structured-data";

export const metadata: Metadata = pageMetadata({
  title: usesPage.title,
  description: usesPage.metaDescription,
  path: "/uses",
});

const row = "flex h-full flex-col gap-1 border border-line-2 bg-panel p-[18px]";

function Item({ item }: { item: UsesItem }) {
  const body = (
    <>
      <span className="flex items-center gap-2.5">
        <UsesLogo item={item} />
        <span className="font-mono text-[15px] font-medium text-fg">
          {item.name}
        </span>
      </span>
      {/* Real spaces between the spans, so text readers (ATS, agents) see separate words. */}
      {item.description ? " " : null}
      {item.description ? (
        <span className="text-sm text-fg/80">{item.description}</span>
      ) : null}
      {item.note ? " " : null}
      {item.note ? (
        <span className="text-[13px] text-muted">{item.note}</span>
      ) : null}
      {item.url ? <NewTab arrow /> : null}
    </>
  );
  // Only a row with somewhere to go looks clickable.
  return item.url ? (
    <a
      href={item.url}
      target="_blank"
      rel="noreferrer"
      className={`${row} group relative transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
    >
      {body}
    </a>
  ) : (
    <div className={row}>{body}</div>
  );
}

export default function UsesPage() {
  return (
    <main>
      <JsonLd data={breadcrumbs([{ name: usesPage.title, path: "/uses" }])} />
      <section className="py-[clamp(56px,7vw,112px)]">
        <div className="wrap">
          <div data-reveal className="mb-[clamp(28px,3vw,48px)]">
            <Label>{usesPage.eyebrow}</Label>
            <h1 className="mt-2.5 font-display text-[clamp(36px,4vw,68px)] font-bold leading-none tracking-[-0.035em]">
              {usesPage.title}
            </h1>
            <p className="mt-4 max-w-[560px] text-muted">{usesPage.intro}</p>
          </div>
          <div className="grid gap-[clamp(40px,5vw,72px)]">
            {uses.map((c) => (
              <section
                key={c.id}
                id={c.id}
                aria-labelledby={`${c.id}-title`}
                className="scroll-mt-20"
              >
                <h2
                  id={`${c.id}-title`}
                  data-reveal
                  className="mb-[clamp(16px,2vw,24px)] font-display text-[clamp(22px,2vw,30px)] font-bold tracking-[-0.03em]"
                >
                  {c.title}
                </h2>
                {/* biome-ignore lint/a11y/useSemanticElements: Safari drops list semantics from list-none lists without role="list" */}
                <ul
                  // biome-ignore lint/a11y/noRedundantRoles: see above
                  role="list"
                  className="grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3"
                >
                  {c.items.map((i) => (
                    <li key={i.name} data-reveal>
                      <Item item={i} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </section>
      <MotionRoot />
    </main>
  );
}
