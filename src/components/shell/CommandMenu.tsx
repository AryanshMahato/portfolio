"use client";

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";
import type { CommandGroup, CommandItem } from "@/lib/commands";
import { toggleTheme } from "./ThemeToggle";

const GROUPS: CommandGroup[] = ["Go to", "Projects", "Actions", "Elsewhere"];

export default function CommandMenu({
  open,
  onOpenChange,
  items,
  email,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CommandItem[];
  email: string;
}) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(id);
  }, [copied]);

  function run(item: CommandItem) {
    onOpenChange(false);
    if (item.track) track(item.track.name, item.track.props);
    if (item.action === "copy-email") {
      navigator.clipboard
        ?.writeText(email)
        .then(() => {
          setCopied(true);
          track("email-copy");
        })
        .catch(() => {});
    } else if (item.action === "toggle-theme") {
      toggleTheme();
    } else if (item.href?.startsWith("http")) {
      window.open(item.href, "_blank", "noopener,noreferrer");
    } else if (item.href) {
      router.push(item.href);
    }
  }

  return (
    <>
      <Command.Dialog
        open={open}
        onOpenChange={onOpenChange}
        label="Command menu"
        overlayClassName="fixed inset-0 z-50 bg-black/60"
        contentClassName="fixed left-1/2 top-[12vh] z-50 w-[min(640px,92vw)] -translate-x-1/2 border border-line-2 bg-panel text-fg shadow-2xl"
      >
        <Command.Input
          placeholder="Type a command or search"
          className="w-full border-b border-line-2 bg-transparent px-4 py-3.5 font-mono text-sm outline-none placeholder:text-faint"
        />
        <Command.List className="max-h-[60vh] overflow-y-auto p-2">
          <Command.Empty className="px-3 py-6 text-center font-mono text-sm text-faint">
            No results.
          </Command.Empty>
          {GROUPS.map((g) => (
            <Command.Group
              key={g}
              heading={g}
              className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.12em] [&_[cmdk-group-heading]]:text-faint"
            >
              {items
                .filter((i) => i.group === g)
                .map((i) => (
                  <Command.Item
                    key={i.id}
                    value={`${i.label} ${i.id}`}
                    onSelect={() => run(i)}
                    className="cursor-pointer px-3 py-2.5 text-sm text-muted data-[selected=true]:bg-panel-2 data-[selected=true]:text-fg"
                  >
                    {i.label}
                  </Command.Item>
                ))}
            </Command.Group>
          ))}
        </Command.List>
      </Command.Dialog>
      {/* Always present, so screen readers announce the text when it appears. */}
      <output
        className={
          copied
            ? "fixed bottom-6 left-1/2 z-50 -translate-x-1/2 border border-accent bg-panel px-3.5 py-2 font-mono text-xs text-fg"
            : "sr-only"
        }
      >
        {copied ? "Email copied" : ""}
      </output>
    </>
  );
}
