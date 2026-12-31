import { Chip } from "@/components/ui/Chip";
import { Logo } from "@/components/ui/Logo";
import { skills } from "@/content";
import { LOGO_SKILLS } from "@/icons/registry";

function Row({ names, reverse }: { names: string[]; reverse?: boolean }) {
  const core = new Set(
    skills.filter((s) => s.level === "core").map((s) => s.name),
  );
  const chips = (hidden: boolean) =>
    names.map((n) => (
      <span key={`${hidden}-${n}`} aria-hidden={hidden || undefined}>
        <Chip name={n} core={core.has(n)} logo={<Logo name={n} />} />
      </span>
    ));
  return (
    <div
      className={`marquee-row my-[5px] flex w-max gap-2 ${reverse ? "marquee-reverse" : ""}`}
    >
      {chips(false)}
      {chips(true)}
    </div>
  );
}

export function StackMarquee() {
  const half = Math.ceil(LOGO_SKILLS.length / 2);
  return (
    <div className="wrap">
      <div className="grid items-center gap-3.5 border-y border-line-2 py-[30px] md:grid-cols-[220px_1fr] md:gap-6">
        <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">
          <span className="font-medium text-faint">my tech</span> stack
        </h2>
        <div className="marquee overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)]">
          <Row names={LOGO_SKILLS.slice(0, half)} />
          <Row names={LOGO_SKILLS.slice(half)} reverse />
        </div>
      </div>
    </div>
  );
}
