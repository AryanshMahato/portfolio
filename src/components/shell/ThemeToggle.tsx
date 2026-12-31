"use client";

import { SunMoon } from "lucide-react";
import { useEffect, useState } from "react";
import { THEME_KEY } from "@/app/head-script";
import { track } from "@/lib/analytics";

export function toggleTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  track("theme-toggle", { to: next });
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage blocked: the choice lasts for this page only.
  }
}

/** Whether the light theme is on, following changes from anywhere (this button, ⌘K). */
function useLightTheme(): boolean | undefined {
  const [light, setLight] = useState<boolean>();
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setLight(root.dataset.theme === "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  return light;
}

/** A toggle button: pressed means the light theme is on (unknown until hydration). */
export function ThemeToggle() {
  const light = useLightTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Light theme"
      aria-pressed={light}
      className="grid size-9 place-items-center border border-line-2 bg-panel text-muted hover:text-fg"
    >
      <SunMoon className="size-4" aria-hidden="true" />
    </button>
  );
}
