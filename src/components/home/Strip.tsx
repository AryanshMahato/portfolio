import { getHomeStats } from "@/app/home-data";

export async function Strip() {
  const stats = await getHomeStats();
  return (
    <dl className="mt-[clamp(48px,6vw,96px)] grid grid-cols-2 border border-line-2 bg-panel md:grid-cols-4">
      {stats.map((s, i) => (
        <div
          key={s.label}
          data-reveal
          className={`flex flex-col-reverse justify-end px-6 py-[22px] ${i % 2 === 0 ? "border-r border-line-2" : ""} ${i < 2 ? "border-b border-line-2 md:border-b-0" : ""} ${i === 1 ? "md:border-r" : ""}`}
        >
          <dt className="mt-1 font-mono text-[11.5px] text-faint sm:text-[12.5px]">
            {s.label}
          </dt>
          <dd
            data-count={s.value}
            className="font-display text-[clamp(26px,2.4vw,42px)] font-semibold tracking-[-0.03em]"
          >
            {s.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
