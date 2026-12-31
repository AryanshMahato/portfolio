import Link from "next/link";
import { profile } from "@/content";
import { buildCommandItems } from "@/lib/commands";
import { initials, siteHost } from "@/lib/profile";
import { CommandTrigger } from "./CommandTrigger";
import { MobileSheet } from "./MobileSheet";
import { NavLinks } from "./NavLinks";
import { ThemeToggle } from "./ThemeToggle";

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-md">
      <nav
        aria-label="Primary"
        className="wrap flex h-16 items-center justify-between"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 font-mono text-[15px] font-medium"
        >
          <span className="grid size-[30px] place-items-center border-[1.5px] border-accent text-[13px] text-accent">
            {initials(profile.name)}
          </span>
          <span>{siteHost(profile)}</span>
        </Link>
        <NavLinks />
        <div className="flex items-center gap-2">
          <CommandTrigger items={buildCommandItems()} email={profile.email} />
          <ThemeToggle />
          <MobileSheet />
        </div>
      </nav>
    </header>
  );
}
