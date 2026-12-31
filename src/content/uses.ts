import type { UsesCategory, UsesCopy } from "./types";

export const usesPage: UsesCopy = {
  eyebrow: "// uses",
  title: "Uses",
  intro:
    "The editor, terminal, CLI tools and AI workflow behind my day-to-day work.",
  metaDescription:
    "The tools, dotfiles and AI workflow Aryansh Mahato uses every day.",
};

export const uses: UsesCategory[] = [
  {
    id: "editor",
    title: "Editor and terminal",
    items: [
      {
        name: "Neovim",
        description: "Vim-fork focused on extensibility and usability",
        note: "Primary editor, AstroNvim config",
        url: "https://neovim.io/",
      },
      {
        name: "Ghostty",
        description:
          "Fast, feature-rich, cross-platform terminal emulator with GPU acceleration",
        note: "Primary terminal on macOS",
        url: "https://ghostty.org/",
      },
      {
        name: "Rio",
        mono: "rio",
        description: "A hardware-accelerated GPU terminal emulator",
        note: "Primary terminal on Windows and Linux",
        url: "https://rioterm.com/",
      },
      {
        name: "zsh + starship",
        description:
          "The minimal, blazing-fast, and infinitely customizable prompt for any shell",
        note: "With autosuggestions and syntax highlighting",
        url: "https://starship.rs/",
      },
      {
        name: "tmux",
        description: "A terminal multiplexer",
        url: "https://github.com/tmux/tmux/wiki",
      },
      {
        name: "Zellij",
        mono: "zj",
        description: "A terminal workspace with batteries included",
        url: "https://zellij.dev/",
      },
      {
        name: "JetBrains IDEs",
        description: "Code your way, ship with confidence",
        note: "All-in-one, used less now since I rarely hand-write code (more in a future post)",
        url: "https://www.jetbrains.com/ides/",
      },
    ],
  },
  {
    id: "cli",
    title: "CLI tools",
    items: [
      {
        name: "k9s",
        mono: "k9s",
        description: "Kubernetes CLI to manage your clusters in style",
        url: "https://k9scli.io/",
      },
      {
        name: "lazygit",
        mono: "lg",
        description: "Simple terminal UI for git commands",
        url: "https://github.com/jesseduffield/lazygit",
      },
      {
        name: "fzf",
        mono: "fzf",
        description: "A command-line fuzzy finder",
        note: "With fzf-git",
        url: "https://junegunn.github.io/fzf/",
      },
      {
        name: "ripgrep",
        mono: "rg",
        description:
          "Recursively searches directories for a regex pattern while respecting your gitignore",
        url: "https://github.com/BurntSushi/ripgrep",
      },
      {
        name: "bat",
        description: "A cat(1) clone with wings",
        note: "Replaces cat",
        url: "https://github.com/sharkdp/bat",
      },
      {
        name: "eza",
        mono: "eza",
        description: "A modern alternative to ls",
        note: "Replaces ls",
        url: "https://eza.rocks/",
      },
      {
        name: "zoxide",
        description: "A smarter cd command",
        note: "Replaces cd",
        url: "https://github.com/ajeetdsouza/zoxide",
      },
      {
        name: "delta",
        mono: "dlt",
        description:
          "A syntax-highlighting interface for git, diff, blame, and grep",
        url: "https://dandavison.github.io/delta/",
      },
      {
        name: "jq",
        description: "Command-line JSON processor",
        url: "https://jqlang.org/",
      },
      {
        name: "gh",
        description: "GitHub's official command line tool",
        url: "https://cli.github.com/",
      },
      {
        name: "thefuck",
        mono: "tf",
        description:
          "Magnificent app which corrects your previous console command",
        url: "https://github.com/nvbn/thefuck",
      },
      {
        name: "Docker",
        description:
          "Helps developers bring their ideas to life by conquering the complexity of app development",
        url: "https://www.docker.com/",
      },
      {
        name: "nvm",
        description:
          "Node Version Manager for multiple active Node.js versions",
        url: "https://github.com/nvm-sh/nvm",
      },
      {
        name: "Bun",
        description:
          "Incredibly fast JavaScript runtime, bundler, test runner, and package manager, all in one",
        url: "https://bun.sh/",
      },
    ],
  },
  {
    id: "dotfiles",
    title: "Dotfiles",
    items: [
      {
        name: "linux-configs",
        note: "Neovim, tmux, Zellij, lazygit and zsh",
        url: "https://github.com/AryanshMahato/linux-configs",
      },
    ],
  },
  {
    id: "ai",
    title: "AI workflow",
    items: [
      {
        name: "Claude Code",
        description: "An agentic coding tool that lives in your terminal",
        note: "Primary agentic development tool",
        url: "https://claude.com/product/claude-code",
      },
      {
        name: "Codex",
        mono: "cx",
        description: "Lightweight coding agent that runs in your terminal",
        url: "https://openai.com/codex/",
      },
      {
        name: "Antigravity",
        mono: "ag",
        description: "The next-gen agent platform",
        url: "https://antigravity.google/",
      },
      {
        name: "Cursor",
        description: "AI coding agent for building ambitious software",
        url: "https://cursor.com/",
      },
      {
        name: "Superpowers skills",
        mono: "sp",
        description:
          "An agentic skills framework and software development methodology that works",
        note: "Spec-driven development",
        url: "https://github.com/obra/superpowers",
      },
      { name: "Custom skills", mono: "cs", note: "For common tasks" },
      {
        name: "Cognee",
        description: "The open-source AI memory platform for agents",
        note: "Agent memory",
        url: "https://www.cognee.ai/",
      },
    ],
  },
  {
    id: "git",
    title: "Git",
    items: [
      {
        name: "GitButler",
        mono: "gb",
        description: "A version control client, backed by Git",
        url: "https://gitbutler.com/",
      },
    ],
  },
  {
    id: "observability",
    title: "Observability",
    items: [
      {
        name: "Grafana",
        description:
          "The open and composable observability and data visualization platform",
        url: "https://grafana.com/",
      },
      {
        name: "New Relic",
        description: "AI-powered observability platform",
        url: "https://newrelic.com/",
      },
      {
        name: "Datadog",
        description: "Cloud monitoring as a service",
        url: "https://www.datadoghq.com/",
      },
      {
        name: "OpenSearch",
        description: "Open source distributed and RESTful search engine",
        url: "https://opensearch.org/",
      },
    ],
  },
  {
    id: "planning",
    title: "Planning, docs and collaboration",
    items: [
      {
        name: "Plane",
        description:
          "A modern project management platform to manage tasks, sprints, docs, and triage",
        url: "https://plane.so/",
      },
      {
        name: "Jira",
        description: "Project management for the AI era",
        url: "https://www.atlassian.com/software/jira",
      },
      {
        name: "Confluence",
        description: "Your team workspace for creating and sharing knowledge",
        url: "https://www.atlassian.com/software/confluence",
      },
      {
        name: "Notion",
        description: "A shared brain for your team and agents",
        url: "https://www.notion.com/",
      },
      {
        name: "Postman",
        description: "API engineering for your agents",
        url: "https://www.postman.com/",
      },
      {
        name: "Figma",
        description: "The collaborative canvas for design, code, and AI",
        url: "https://www.figma.com/",
      },
      {
        name: "GitHub",
        description: "AI-powered developer platform",
        url: "https://github.com/",
      },
      {
        name: "GitLab",
        description:
          "The intelligent orchestration platform for the entire software lifecycle",
        url: "https://about.gitlab.com/",
      },
    ],
  },
];
