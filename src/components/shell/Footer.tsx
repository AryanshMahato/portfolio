import Link from "next/link";
import { Fragment } from "react";
import { profile, socials } from "@/content";
import { networkFor, trackAttrs } from "@/lib/analytics";
import { NAV_LINKS } from "@/lib/commands";
import { initials, siteHost } from "@/lib/profile";

const MACHINE = ["/resume.md", "/resume.json", "/llms.txt"];

export function Footer() {
  const social = socials.filter((s) => s.id !== "email");
  return (
    <footer className="border-t border-line-2 pt-11 pb-16">
      <div className="wrap grid grid-cols-2 gap-6 text-sm text-muted md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-mono text-[15px] font-medium text-fg"
          >
            <span className="grid size-[30px] place-items-center border-[1.5px] border-accent text-[13px] text-accent">
              {initials(profile.name)}
            </span>
            {siteHost(profile)}
          </Link>
          <p className="mt-3 max-w-[340px]">{profile.title}.</p>
        </div>
        <FooterCol
          title="site"
          links={NAV_LINKS.filter((l) => l.href !== "/")}
        />
        <FooterCol
          title="social"
          links={social.map((s) => ({
            label: s.label,
            href: s.url,
            track: trackAttrs("social-click", { network: networkFor(s.url) }),
          }))}
        />
        <FooterCol
          title="machine-readable"
          links={MACHINE.map((h) => ({ label: h.slice(1), href: h }))}
        />
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string; track?: Record<string, string> }[];
}) {
  return (
    <div>
      <h2 className="mb-2.5 font-mono text-xs font-medium text-accent">
        {/* Decoration only: screen readers would say "slash slash". */}
        <span aria-hidden="true">{"// "}</span>
        {title}
      </h2>
      {/* Spaces between block links keep labels separate words for text readers. */}
      {links.map((l) => (
        <Fragment key={l.href}>
          {" "}
          <a href={l.href} className="my-1.5 block hover:text-fg" {...l.track}>
            {l.label}
          </a>
        </Fragment>
      ))}
    </div>
  );
}
