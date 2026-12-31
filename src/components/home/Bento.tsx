import Link from "next/link";
import { Chip } from "@/components/ui/Chip";
import { Label } from "@/components/ui/Label";
import { Logo } from "@/components/ui/Logo";
import { NewTab } from "@/components/ui/NewTab";
import { certifications, home, skills } from "@/content";
import { networkFor, trackAttrs } from "@/lib/analytics";
import { driverTabs } from "@/lib/stats";
import { DailyDrivers } from "./DailyDrivers";
import { TimezoneTile } from "./TimezoneTile";

const tile =
  "relative overflow-hidden border border-line-2 bg-panel p-6 lg:min-h-[230px]";
const tileTitle =
  "mt-2.5 mb-[18px] font-display text-[clamp(19px,1.35vw,23px)] font-semibold leading-[1.3] tracking-[-0.015em]";

export function Bento() {
  const tabs = driverTabs(skills, home.dailyDrivers);
  const core = new Set(
    skills.filter((s) => s.level === "core").map((s) => s.name),
  );
  const names = new Set(Object.values(tabs).flat());
  const docs = new Map(skills.map((s) => [s.name, s.docs]));
  const chips = Object.fromEntries(
    [...names].map((n) => [
      n,
      <Chip
        key={n}
        name={n}
        core={core.has(n)}
        logo={<Logo name={n} />}
        docs={docs.get(n)}
      />,
    ]),
  );
  const w = home.howIWork;
  return (
    <div className="mt-3.5 grid grid-cols-1 gap-3.5 md:grid-cols-12">
      <div
        data-reveal
        data-spotlight
        data-tile="how-i-work"
        className={`${tile} md:col-span-12 lg:col-span-5`}
      >
        <Label>{"// how-i-work"}</Label>
        <h2 className={tileTitle}>{w.title}</h2>
        <div className="flex flex-wrap items-center gap-y-2">
          {w.flow.map((step, i) => (
            <span key={step} className="flex items-center">
              {i > 0 ? (
                <i
                  aria-hidden="true"
                  className="flow-dash mx-0 h-px w-3.5 sm:w-6"
                />
              ) : null}
              <span
                className={`whitespace-nowrap border bg-panel-2 px-2 py-1.5 font-mono text-xs ${step === w.active ? "border-accent text-accent" : "border-line-2"}`}
              >
                {step}
              </span>
            </span>
          ))}
        </div>
        <p className="mt-[18px] text-sm text-muted">{w.note}</p>
        <Link
          href="/uses#ai"
          className="mt-4 inline-block font-mono text-xs text-faint hover:text-accent"
        >
          → /uses#ai
        </Link>
      </div>
      <div
        data-reveal
        data-spotlight
        data-tile="daily-drivers"
        className={`${tile} md:col-span-12 lg:col-span-7`}
      >
        <Label>{"// daily-drivers"}</Label>
        <h2 className={tileTitle}>The stack behind everything I ship</h2>
        <DailyDrivers tabs={tabs} chips={chips} />
      </div>
      <div
        data-reveal
        data-spotlight
        data-tile="timezone"
        className={`${tile} @container md:col-span-12`}
      >
        <Label>{"// timezone"}</Label>
        <h2 className={tileTitle}>{home.timezone.title}</h2>
        <TimezoneTile />
      </div>
      <div
        data-reveal
        data-spotlight
        data-tile="what-i-bring"
        className={`${tile} md:col-span-6`}
      >
        <Label>{"// what-i-bring"}</Label>
        <h2 className={tileTitle}>{home.whatIBring.title}</h2>
        <div className="flex flex-wrap gap-1.5">
          {home.whatIBring.chips.map((c) => (
            <Chip key={c} name={c} logo={<span />} />
          ))}
        </div>
      </div>
      <div
        data-reveal
        data-spotlight
        data-tile="certified"
        className={`${tile} md:col-span-6`}
      >
        <Label>{"// certified"}</Label>
        {certifications.map((c) => (
          <a
            key={c.name}
            href={c.url}
            target="_blank"
            rel="noreferrer"
            {...(c.url
              ? trackAttrs("social-click", { network: networkFor(c.url) })
              : {})}
            data-lift
            className="relative mt-2.5 flex items-center gap-3 border border-line-2 bg-panel-2 p-3 text-sm hover:border-accent"
          >
            <i className="grid size-[34px] flex-none place-items-center border-[1.5px] border-accent font-mono text-[11px] font-semibold not-italic text-accent">
              {c.badge}
            </i>
            <span>
              <b className="font-medium">{c.name}</b>
              <br />
              <small className="font-mono text-xs text-faint">
                {c.issuer} · {c.year}
              </small>
            </span>
            <NewTab arrow />
          </a>
        ))}
      </div>
    </div>
  );
}
