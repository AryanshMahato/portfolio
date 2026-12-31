import { getYearsBuilding } from "@/app/home-data";
import { Button } from "@/components/ui/Button";
import { Label } from "@/components/ui/Label";
import { achievements, experience, home } from "@/content";
import { numberWord } from "@/lib/stats";

const month = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const fmt = (ym: string) => month.format(new Date(`${ym}-01T00:00:00Z`));

function awards() {
  const byTitle = new Map<string, { org: string; periods: string[] }>();
  for (const a of achievements) {
    const entry = byTitle.get(a.title) ?? { org: a.org, periods: [] };
    entry.periods.push(a.period);
    byTitle.set(a.title, entry);
  }
  return [...byTitle].map(([title, v]) => ({
    title,
    org: v.org.split(" ")[0],
    periods: v.periods.sort().join(" & "),
  }));
}

export async function ExperienceSection() {
  const years = await getYearsBuilding();
  return (
    <section
      id="experience"
      className="scroll-mt-20 pb-[clamp(56px,7vw,112px)]"
    >
      <div className="wrap grid grid-cols-1 items-start gap-[clamp(24px,4vw,72px)] lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Label>{home.experienceEyebrow}</Label>
          <h2 className="mt-2.5 mb-[22px] font-display text-[clamp(36px,4vw,68px)] font-bold leading-none tracking-[-0.035em]">
            {`${years}+ years, ${numberWord(experience.length)} roles.`}
          </h2>
          <ol className="grid grid-cols-1 gap-2.5">
            {experience.map((e) => (
              <li
                key={`${e.company}-${e.start}`}
                data-reveal
                className="grid grid-cols-[auto_1fr] items-center gap-x-4 border border-line-2 bg-panel px-[18px] py-4 sm:grid-cols-[auto_1fr_auto]"
              >
                <span
                  aria-hidden="true"
                  className={`size-2.5 border-[1.5px] ${e.end === null ? "border-accent bg-accent" : "border-line-2"}`}
                />
                <div>
                  <b className="block font-medium">{e.company}</b>
                  <small className="text-[13px] text-muted">{e.role}</small>
                </div>
                <span className="col-start-2 font-mono text-[12.5px] text-faint sm:col-start-auto sm:text-right">
                  {fmt(e.start)} to {e.end ? fmt(e.end) : "now"}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="handles border border-line-2 bg-panel p-[30px] lg:mt-[110px]">
          <span className="h" aria-hidden="true" />
          <span className="h" aria-hidden="true" />
          <span className="h" aria-hidden="true" />
          <span className="h" aria-hidden="true" />
          <Label>{"// recognition"}</Label>
          {awards().map((a) => (
            <div
              key={a.title}
              className="mt-2.5 flex items-center gap-3 border border-line-2 bg-panel-2 p-3 text-sm"
            >
              <i
                aria-hidden="true"
                className="grid size-[34px] flex-none place-items-center border-[1.5px] border-accent font-mono text-[11px] not-italic text-accent"
              >
                ★
              </i>
              <span>
                <b className="font-medium">{a.title}</b>
                <br />
                <small className="font-mono text-xs text-faint">
                  {a.org} · {a.periods}
                </small>
              </span>
            </div>
          ))}
          <h3 className="mt-[22px] mb-2 font-display text-[clamp(26px,2.4vw,38px)] font-bold leading-[1.1] tracking-[-0.03em]">
            <span className="text-faint">{home.contact.lead}</span>
            <br />
            {home.contact.title}
          </h3>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button href="/contact" variant="primary">
              Get in touch
            </Button>
            <Button href="/resumes">Résumés</Button>
          </div>
        </div>
      </div>
    </section>
  );
}
