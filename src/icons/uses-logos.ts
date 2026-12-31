// /uses tool name → logo. Simple Icons where it has the brand; the rest are vendored from
// each project's repo by scripts/vendor-uses-logos.ts. Tools with neither show a monogram
// (UsesItem.mono). Kept apart from the skill registry so the stack marquee and /logos.svg
// are unaffected.
import {
  siBat,
  siBun,
  siClaudecode,
  siConfluence,
  siCursor,
  siDatadog,
  siDocker,
  siFigma,
  siGhostty,
  siGithub,
  siGitlab,
  siGrafana,
  siJetbrains,
  siJira,
  siNeovim,
  siNewrelic,
  siNotion,
  siNvm,
  siOpensearch,
  siPlane,
  siPostman,
  siStarship,
  siTmux,
} from "simple-icons";
import type { LogoSource } from "./registry";
import { logoId } from "./registry";
import { USES_VENDORED } from "./uses-vendored";

const si = (i: { path: string; hex: string }): LogoSource => ({
  kind: "si",
  path: i.path,
  hex: i.hex,
});
const vendored = (key: keyof typeof USES_VENDORED): LogoSource => ({
  kind: "vendored",
  viewBox: USES_VENDORED[key].viewBox,
  body: USES_VENDORED[key].body,
});

const USES_LOGOS: Record<string, LogoSource> = {
  Neovim: si(siNeovim),
  Ghostty: si(siGhostty),
  "zsh + starship": si(siStarship),
  tmux: si(siTmux),
  "JetBrains IDEs": si(siJetbrains),
  bat: si(siBat),
  zoxide: vendored("zoxide"),
  jq: vendored("jq"),
  gh: si(siGithub),
  Docker: si(siDocker),
  nvm: si(siNvm),
  Bun: si(siBun),
  "linux-configs": si(siGithub),
  "Claude Code": si(siClaudecode),
  Cursor: si(siCursor),
  Cognee: vendored("cognee"),
  Grafana: si(siGrafana),
  "New Relic": si(siNewrelic),
  Datadog: si(siDatadog),
  OpenSearch: si(siOpensearch),
  Plane: si(siPlane),
  Jira: si(siJira),
  Confluence: si(siConfluence),
  Notion: si(siNotion),
  Postman: si(siPostman),
  Figma: si(siFigma),
  GitHub: si(siGithub),
  GitLab: si(siGitlab),
};

export const USES_LOGO_NAMES: string[] = Object.keys(USES_LOGOS);

export function usesLogoFor(name: string): LogoSource | undefined {
  return USES_LOGOS[name];
}

/** Stable id for a logo inside the /uses-logos.svg sprite. */
export function usesLogoId(name: string): string {
  return logoId(name).replace(/^logo-/, "uses-");
}
