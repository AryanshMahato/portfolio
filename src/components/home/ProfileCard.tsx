import { experience, profile } from "@/content";
import { trackAttrs } from "@/lib/analytics";
import { LiveClock } from "./LiveClock";

export function ProfileCard() {
  const current = experience.find((e) => e.end === null);
  const rows: [string, React.ReactNode][] = [
    ["role", current?.role],
    ["at", current?.company.split(" ")[0]],
    [
      "local_time",
      <LiveClock
        key="t"
        tz={profile.timezone}
        suffix={` ${profile.timezoneShort}`}
        fallback={profile.timezoneLabel}
      />,
    ],
    ["overlaps", profile.workRegions.join(" · ")],
    [
      "contact",
      <a
        key="e"
        href={`mailto:${profile.email}`}
        className="hover:text-accent"
        {...trackAttrs("email-click", { place: "profile-card" })}
      >
        {profile.email}
      </a>,
    ],
  ];
  return (
    <div
      id="profile-card"
      data-wire-to
      className="border border-line-2 bg-panel"
    >
      <div className="flex justify-between gap-2 border-b border-line-2 px-4 py-3 font-mono text-xs text-faint">
        <span>
          <span className="led" aria-hidden="true" />
          &nbsp; {profile.handle}
        </span>
        <span>node · {profile.region}</span>
      </div>
      <dl className="grid grid-cols-1 gap-3 p-[18px] font-mono text-sm">
        {rows.map(([k, v]) => (
          <div
            key={k}
            className="flex justify-between gap-3 border-b border-dashed border-line-2 pb-2.5 text-muted last:border-0 last:pb-0"
          >
            <dt>{k}</dt>
            <dd className="text-right font-medium text-fg">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
