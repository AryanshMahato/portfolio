import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as c from "@/content";
import { caseStudyProblems } from "@/lib/case-study";
import { findDiscretionLeaks } from "@/lib/discretion";
import { regionFor } from "@/lib/overlap";
import { driverTabs } from "@/lib/stats";
import { collectStrings, findEmDashes } from "@/lib/typography";

describe("experience", () => {
  it("has exactly one current role, SourceFuse", () => {
    const current = c.experience.filter((e) => e.end === null);
    expect(current.map((e) => e.company)).toEqual(["SourceFuse Technologies"]);
  });

  it("is sorted newest first with valid YYYY-MM dates and start <= end", () => {
    const re = /^\d{4}-(0[1-9]|1[0-2])$/;
    c.experience.forEach((e, i) => {
      expect(e.start).toMatch(re);
      if (e.end) {
        expect(e.end).toMatch(re);
        expect(e.start <= e.end).toBe(true);
      }
      if (i > 0) expect(c.experience[i - 1].start > e.start).toBe(true);
    });
  });
});

const ARC_HIGHLIGHT =
  "Contributed to ARC by SourceFuse, an open-source meta-framework built on LoopBack, through architecture suggestions, code reviews and mentoring.";

describe("experience highlights", () => {
  it("lists the six companies newest first", () => {
    expect(c.experience.map((e) => e.company)).toEqual([
      "SourceFuse Technologies",
      "Techgrit",
      "Custiv",
      "AffordMedical Technologies",
      "Craftveda",
      "Freelance",
    ]);
  });

  it("freelance precedes Craftveda and keeps 7+ years", () => {
    const f = c.experience.find((e) => e.company === "Freelance");
    expect(f?.start).toBe("2019-06");
    expect(f?.end).toBe("2020-04");
    expect(f?.role).toBe("Freelance Software Engineer");
    expect(f?.highlights).toEqual([
      {
        text: "Built web applications for independent clients, end to end.",
        tags: ["js", "frontend", "backend"],
      },
    ]);
  });

  it("every highlight has text and at least one tag", () => {
    for (const e of c.experience)
      for (const h of e.highlights) {
        expect(h.text.trim(), e.company).not.toBe("");
        expect(h.tags.length, h.text).toBeGreaterThan(0);
      }
  });

  it("describes open-source work as ARC, not LoopBack PRs", () => {
    const sourcefuse = c.experience.find(
      (e) => e.company === "SourceFuse Technologies",
    );
    expect(sourcefuse?.highlights.map((h) => h.text)).toContain(ARC_HIGHLIGHT);
    const all = c.experience.flatMap((e) => e.highlights.map((h) => h.text));
    for (const text of all)
      expect(text).not.toMatch(
        /open-source projects in the LoopBack ecosystem/i,
      );
    expect(
      c.skills.some((s) => s.name === "LoopBack" && s.group === "Backend"),
    ).toBe(true);
  });
});

// Owner checklist, 2026-11-25 (spec Appendix A) plus four core AWS services.
const OWNER_TICKED = [
  "SQL",
  "Bash",
  "HTML & CSS",
  "Sass / SCSS",
  "Kotlin",
  "Tailwind CSS",
  "RxJS",
  "Redux Toolkit",
  "Zustand",
  "Material UI",
  "shadcn/ui",
  "Storybook",
  "Vite",
  "Webpack",
  "React Native",
  "Motion (Framer Motion)",
  "React Hook Form",
  "Three.js",
  "REST APIs",
  "GraphQL",
  "Apollo",
  "WebSockets",
  "Socket.IO",
  "Fastify",
  "Bun",
  "FastAPI",
  "Django",
  "Flask",
  "Spring Boot",
  "ASP.NET Core",
  "Prisma",
  "TypeORM",
  "Sequelize",
  "Mongoose",
  "Swagger / OpenAPI",
  "OAuth 2.0 / OIDC",
  "JWT",
  "Keycloak",
  "Auth0",
  "MySQL",
  "SQLite",
  "RabbitMQ",
  "Kinesis",
  "Snowflake",
  "BigQuery",
  "EKS",
  "Lambda",
  "RDS",
  "S3",
  "API Gateway",
  "CloudFront",
  "ECS / Fargate",
  "EC2",
  "IAM",
  "CloudWatch",
  "SQS",
  "SNS",
  "Step Functions",
  "Cognito",
  "Route 53",
  "Secrets Manager",
  "CDK",
  "CloudFormation",
  "DynamoDB Streams",
  "Aurora",
  "AKS",
  "Azure Functions",
  "Google Cloud (GCP)",
  "GKE",
  "Cloud Run",
  "Terraform",
  "Kubernetes Operators",
  "Istio",
  "Karpenter",
  "Docker Compose",
  "GitHub Actions",
  "GitLab CI",
  "Jenkins",
  "Nginx",
  "Linux",
  "Prometheus",
  "Grafana",
  "OpenTelemetry",
  "Observability",
  "Jest",
  "Vitest",
  "Playwright",
  "Cypress",
  "Testing Library",
  "Mocha / Chai",
  "Supertest",
  "TDD",
  "Claude Code",
  "Cursor",
  "GitHub Copilot",
  "MCP (Model Context Protocol)",
  "Agent skills",
  "Prompt engineering",
  "LangChain",
  "RAG",
  "Vector databases",
  "Git",
  "GitHub",
  "GitLab",
  "Jira",
  "Plane",
  "Notion",
  "Confluence",
  "Postman",
  "Figma",
  "VS Code",
  "Neovim",
  "Nx",
  "Turborepo",
  "pnpm",
  "System Design",
  "Distributed Systems",
  "Event-Driven Architecture",
  "Domain-Driven Design",
  "Clean Architecture",
  "Performance Optimization",
  "Security (OWASP)",
  "Mentoring",
  "Technical Interviewing",
  "Technical Writing",
  "Estimation & Planning",
  "Stakeholder Management",
  "VPC",
  "EventBridge",
  "ElastiCache",
  "SES",
];

const OWNER_UNTICKED = [
  "PHP",
  "NgRx",
  "Hono",
  "Deno",
  "Debezium",
  "Airflow",
  "Apache Spark",
  "Azure DevOps",
  "Azure Service Bus",
  "Pulumi",
  "Kustomize",
  "Datadog",
  "Sentry",
  "ELK Stack",
  "HashiCorp Vault",
  "k6",
  "Pact (contract testing)",
  "Claude API",
  "OpenAI API",
];

describe("skills", () => {
  const names = (level: string) =>
    c.skills
      .filter((s) => s.level === level)
      .map((s) => s.name)
      .sort();

  it("skill names are unique (case-insensitive)", () => {
    const lower = c.skills.map((s) => s.name.toLowerCase());
    expect(new Set(lower).size).toBe(lower.length);
  });

  it("core skills are exactly the flagship set", () => {
    expect(names("core")).toEqual(
      [
        "AWS",
        "Go",
        "JavaScript",
        "Kubernetes",
        "Node.js",
        "React",
        "TypeScript",
        "Linux",
        "Neovim",
      ].sort(),
    );
  });

  it("includes every skill the owner ticked", () => {
    const all = new Set(c.skills.map((s) => s.name.toLowerCase()));
    const missing = OWNER_TICKED.filter((n) => !all.has(n.toLowerCase()));
    expect(missing).toEqual([]);
  });

  it("does not include skills the owner left unticked", () => {
    const all = new Set(c.skills.map((s) => s.name.toLowerCase()));
    const present = OWNER_UNTICKED.filter((n) => all.has(n.toLowerCase()));
    expect(present).toEqual([]);
  });

  it("familiar skills are exactly C++ and Rust", () => {
    expect(names("familiar")).toEqual(["C++", "Rust"]);
  });

  it("includes the owner's frontend frameworks", () => {
    const all = c.skills.map((s) => s.name);
    for (const fw of [
      "React",
      "Angular",
      "Svelte",
      "Vue",
      "Preact",
      "Vanilla JS",
    ])
      expect(all).toContain(fw);
  });
});

describe("projects", () => {
  it("has unique kebab-case slugs", () => {
    const slugs = c.projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("every flagship has a complete case study", () => {
    for (const p of c.projects.filter((p) => p.tier === "flagship")) {
      expect(p.caseStudy, p.slug).toBeDefined();
      if (p.caseStudy)
        expect(caseStudyProblems(p.caseStudy), p.slug).toEqual([]);
    }
  });

  it("the four featured projects are flagships", () => {
    for (const slug of c.home.featured) {
      const p = c.projects.find((x) => x.slug === slug);
      expect(p?.tier, slug).toBe("flagship");
    }
  });

  it("flagship periods fall within the org's tenure", () => {
    for (const p of c.projects.filter((p) => p.tier === "flagship")) {
      const exp = c.experience.find((e) => e.company === p.org);
      expect(exp, p.slug).toBeDefined();
      const period = p.caseStudy?.period;
      if (!exp || !period) continue;
      expect(period.start >= exp.start, `${p.slug} start`).toBe(true);
      expect((period.end ?? "9999-12") <= (exp.end ?? "9999-12"), p.slug).toBe(
        true,
      );
    }
  });

  it("flagship periods match the owner's dates", () => {
    const want: Record<string, [string, string]> = {
      "telecom-ingestion-engine": ["2026-02", "2026-11"],
      "partner-lifecycle-platform": ["2024-12", "2026-02"],
      "project-management-tool": ["2023-12", "2024-12"],
      "go-ecommerce-platform": ["2020-11", "2022-02"],
    };
    for (const [slug, [start, end]] of Object.entries(want)) {
      const p = c.projects.find((x) => x.slug === slug);
      expect(p?.caseStudy?.period, slug).toEqual({ start, end });
    }
  });

  it('every project org is an experience company or "Personal"', () => {
    const orgs = new Set([...c.experience.map((e) => e.company), "Personal"]);
    for (const p of c.projects)
      expect(orgs.has(p.org), `${p.slug}: ${p.org}`).toBe(true);
  });

  it("has the expected project slugs", () => {
    expect(c.projects.map((p) => p.slug)).toEqual([
      "telecom-ingestion-engine",
      "partner-lifecycle-platform",
      "project-management-tool",
      "go-ecommerce-platform",
      "arc-by-sourcefuse",
      "construction-file-processing",
      "supply-chain-management",
      "telemedicine-app",
    ]);
  });
});

describe("links", () => {
  it("socials and cert urls are https or mailto", () => {
    const urls = [
      ...c.socials.map((s) => s.url),
      ...c.certifications.flatMap((x) => (x.url ? [x.url] : [])),
    ];
    for (const u of urls) expect(u).toMatch(/^(https:\/\/|mailto:)/);
  });
});

describe("discretion", () => {
  it("no content advertises job-seeking or availability", () => {
    expect(findDiscretionLeaks(JSON.stringify(c))).toEqual([]);
  });
});

describe("typography", () => {
  it("no content string contains an em dash", () => {
    expect(collectStrings(c).filter((s) => findEmDashes(s) > 0)).toEqual([]);
  });
});

describe("diagram files", () => {
  const dir = join(process.cwd(), "src/content/diagrams");
  const has = (name: string) => existsSync(join(dir, `${name}.diagram`));
  const sources = () =>
    readdirSync(dir)
      .filter((f) => f.endsWith(".diagram"))
      .map((f) => readFileSync(join(dir, f), "utf8"));

  it("every flagship has a case-study diagram and every featured project a preview", () => {
    for (const p of c.projects.filter((x) => x.tier === "flagship"))
      expect(has(p.slug), p.slug).toBe(true);
    for (const slug of c.home.featured)
      expect(has(`${slug}.preview`), slug).toBe(true);
  });

  it("diagram names in content refer to existing files", () => {
    for (const p of c.projects) {
      if (p.caseStudy) expect(has(p.caseStudy.diagram), p.slug).toBe(true);
      if (p.preview) expect(has(p.preview), p.slug).toBe(true);
    }
  });

  it("diagram text passes the discretion and em dash checks", () => {
    const all = sources();
    expect(all.length).toBeGreaterThan(0);
    for (const s of all) {
      expect(findDiscretionLeaks(s)).toEqual([]);
      expect(findEmDashes(s)).toBe(0);
    }
  });
});

describe("positioning", () => {
  it("profile carries the confirmed positioning", () => {
    expect(c.profile.title).toBe("Tech Lead · Full-Stack & Cloud Architect");
    expect(c.profile.headline).toBe(
      "I lead engineering teams, and I'm the engineer other seniors bring their hardest problems to.",
    );
    expect(c.profile.metaDescription.length).toBeGreaterThan(0);
    expect(c.profile.metaDescription.length).toBeLessThanOrEqual(160);
  });

  it("every certification links to Credly", () => {
    for (const cert of c.certifications)
      expect(cert.url, cert.name).toMatch(
        /^https:\/\/www\.credly\.com\/badges\//,
      );
  });

  it("achievements match the résumé exactly", () => {
    expect(
      c.achievements.map((a) => `${a.title} | ${a.org} | ${a.period}`),
    ).toEqual([
      "Developer of the Quarter | SourceFuse Technologies | 2025 Q4",
      "Developer of the Quarter | SourceFuse Technologies | 2025 Q3",
      "Solid Work Ethics and Accountability | SourceFuse Technologies | 2024 Q4",
    ]);
  });
});

describe("home", () => {
  const slugs = c.projects.map((p) => p.slug);
  const skillNames = new Set(c.skills.map((s) => s.name));

  it("features the four flagship projects in order", () => {
    expect(c.home.featured).toEqual([
      "telecom-ingestion-engine",
      "partner-lifecycle-platform",
      "project-management-tool",
      "go-ecommerce-platform",
    ]);
    for (const slug of c.home.featured) expect(slugs).toContain(slug);
  });

  it("daily drivers are all skills", () => {
    expect(c.home.dailyDrivers.filter((n) => !skillNames.has(n))).toEqual([]);
  });

  it("services are the six approved titles in order", () => {
    expect(c.services.map((s) => s.title)).toEqual([
      "Full-Stack Development",
      "Technical Leadership",
      "Cloud Architecture",
      "Architecture & Code Review",
      "Data & Scale",
      "AI-Assisted Engineering",
    ]);
  });

  it("process has six steps", () => {
    expect(c.process).toHaveLength(6);
  });

  it("every timezone is a valid IANA zone", () => {
    const t = c.home.timezone;
    for (const tz of [t.home.tz, ...t.regions.map((r) => r.tz)])
      expect(
        () => new Intl.DateTimeFormat("en-GB", { timeZone: tz }),
      ).not.toThrow();
  });

  it("timezone hours are HH:MM and the regions are US, EU, AUS, JP", () => {
    const t = c.home.timezone;
    for (const v of [
      t.hours.start,
      t.hours.end,
      t.workday.start,
      t.workday.end,
    ])
      expect(v).toMatch(/^\d\d:\d\d$/);
    expect(t.regions.map((r) => r.key)).toEqual(["US", "EU", "AUS", "JP"]);
    expect(t.workday).toEqual({ start: "09:00", end: "18:00" });
    expect(t.copy.ofYourDay).toContain("9 to 6");
  });

  it("US matches the legacy zone names Chrome and Edge still report", () => {
    for (const z of [
      "America/Indianapolis",
      "America/Louisville",
      "America/Fort_Wayne",
      "America/Knox_IN",
      "America/Shiprock",
      "America/Atka",
    ])
      expect(regionFor(z, c.home.timezone.regions)).toBe("US");
  });
});

describe("services", () => {
  it("link only where there is a destination", () => {
    expect(c.services.map((s) => [s.title, s.href ?? null])).toEqual([
      ["Full-Stack Development", "/work"],
      ["Technical Leadership", "/work"],
      ["Cloud Architecture", "/work"],
      ["Architecture & Code Review", null],
      ["Data & Scale", "/work"],
      ["AI-Assisted Engineering", "/uses#ai"],
    ]);
  });
});

// Concepts with no single official documentation page stay static chips.
const NO_DOCS = [
  "REST APIs",
  "Observability",
  "Prompt engineering",
  "RAG",
  "Vector databases",
  "Agent skills",
];

describe("skill docs", () => {
  const shown = [
    ...new Set(Object.values(driverTabs(c.skills, c.home.dailyDrivers)).flat()),
  ];
  const byName = new Map(c.skills.map((s) => [s.name, s]));

  it("every daily drivers technology links to its docs, concepts do not", () => {
    const missing = shown.filter((n) => !byName.get(n)?.docs);
    expect(missing.sort()).toEqual([...NO_DOCS].sort());
  });

  it("docs URLs are https", () => {
    for (const s of c.skills)
      if (s.docs) expect(s.docs, s.name).toMatch(/^https:\/\//);
  });
});

describe("uses", () => {
  it("has the approved categories in order", () => {
    expect(c.uses.map((u) => u.id)).toEqual([
      "editor",
      "cli",
      "dotfiles",
      "ai",
      "git",
      "observability",
      "planning",
    ]);
    expect(c.uses.map((u) => u.title)).toEqual([
      "Editor and terminal",
      "CLI tools",
      "Dotfiles",
      "AI workflow",
      "Git",
      "Observability",
      "Planning, docs and collaboration",
    ]);
  });

  it("lists the approved items per category", () => {
    expect(
      Object.fromEntries(c.uses.map((u) => [u.id, u.items.map((i) => i.name)])),
    ).toEqual({
      editor: [
        "Neovim",
        "Ghostty",
        "Rio",
        "zsh + starship",
        "tmux",
        "Zellij",
        "JetBrains IDEs",
      ],
      cli: [
        "k9s",
        "lazygit",
        "fzf",
        "ripgrep",
        "bat",
        "eza",
        "zoxide",
        "delta",
        "jq",
        "gh",
        "thefuck",
        "Docker",
        "nvm",
        "Bun",
      ],
      dotfiles: ["linux-configs"],
      ai: [
        "Claude Code",
        "Codex",
        "Antigravity",
        "Cursor",
        "Superpowers skills",
        "Custom skills",
        "Cognee",
      ],
      git: ["GitButler"],
      observability: ["Grafana", "New Relic", "Datadog", "OpenSearch"],
      planning: [
        "Plane",
        "Jira",
        "Confluence",
        "Notion",
        "Postman",
        "Figma",
        "GitHub",
        "GitLab",
      ],
    });
  });

  it("links every item over https except Custom skills", () => {
    const items = c.uses.flatMap((u) => u.items);
    for (const i of items)
      if (i.url) expect(i.url, i.name).toMatch(/^https:\/\//);
    expect(items.filter((i) => !i.url).map((i) => i.name)).toEqual([
      "Custom skills",
    ]);
  });

  it("links the public dotfiles repo", () => {
    const dot = c.uses.find((u) => u.id === "dotfiles")?.items[0];
    expect(dot?.url).toBe("https://github.com/AryanshMahato/linux-configs");
  });
});

describe("uses notes", () => {
  it("carry only the owner-approved notes", () => {
    const notes = Object.fromEntries(
      c.uses.flatMap((u) =>
        u.items.filter((i) => i.note).map((i) => [i.name, i.note]),
      ),
    );
    expect(notes).toEqual({
      Neovim: "Primary editor, AstroNvim config",
      Ghostty: "Primary terminal on macOS",
      Rio: "Primary terminal on Windows and Linux",
      "zsh + starship": "With autosuggestions and syntax highlighting",
      "JetBrains IDEs":
        "All-in-one, used less now since I rarely hand-write code (more in a future post)",
      fzf: "With fzf-git",
      bat: "Replaces cat",
      eza: "Replaces ls",
      zoxide: "Replaces cd",
      "linux-configs": "Neovim, tmux, Zellij, lazygit and zsh",
      "Claude Code": "Primary agentic development tool",
      "Superpowers skills": "Spec-driven development",
      "Custom skills": "For common tasks",
      Cognee: "Agent memory",
    });
  });
});

describe("uses descriptions", () => {
  it("match the approved lines", () => {
    const items = c.uses.flatMap((u) => u.items);
    expect(
      Object.fromEntries(
        items.filter((i) => i.description).map((i) => [i.name, i.description]),
      ),
    ).toEqual({
      Neovim: "Vim-fork focused on extensibility and usability",
      Ghostty:
        "Fast, feature-rich, cross-platform terminal emulator with GPU acceleration",
      Rio: "A hardware-accelerated GPU terminal emulator",
      "zsh + starship":
        "The minimal, blazing-fast, and infinitely customizable prompt for any shell",
      tmux: "A terminal multiplexer",
      Zellij: "A terminal workspace with batteries included",
      "JetBrains IDEs": "Code your way, ship with confidence",
      k9s: "Kubernetes CLI to manage your clusters in style",
      lazygit: "Simple terminal UI for git commands",
      fzf: "A command-line fuzzy finder",
      ripgrep:
        "Recursively searches directories for a regex pattern while respecting your gitignore",
      bat: "A cat(1) clone with wings",
      eza: "A modern alternative to ls",
      zoxide: "A smarter cd command",
      delta: "A syntax-highlighting interface for git, diff, blame, and grep",
      jq: "Command-line JSON processor",
      gh: "GitHub's official command line tool",
      thefuck: "Magnificent app which corrects your previous console command",
      Docker:
        "Helps developers bring their ideas to life by conquering the complexity of app development",
      nvm: "Node Version Manager for multiple active Node.js versions",
      Bun: "Incredibly fast JavaScript runtime, bundler, test runner, and package manager, all in one",
      "Claude Code": "An agentic coding tool that lives in your terminal",
      Codex: "Lightweight coding agent that runs in your terminal",
      Antigravity: "The next-gen agent platform",
      Cursor: "AI coding agent for building ambitious software",
      "Superpowers skills":
        "An agentic skills framework and software development methodology that works",
      Cognee: "The open-source AI memory platform for agents",
      GitButler: "A version control client, backed by Git",
      Grafana:
        "The open and composable observability and data visualization platform",
      "New Relic": "AI-powered observability platform",
      Datadog: "Cloud monitoring as a service",
      OpenSearch: "Open source distributed and RESTful search engine",
      Plane:
        "A modern project management platform to manage tasks, sprints, docs, and triage",
      Jira: "Project management for the AI era",
      Confluence: "Your team workspace for creating and sharing knowledge",
      Notion: "A shared brain for your team and agents",
      Postman: "API engineering for your agents",
      Figma: "The collaborative canvas for design, code, and AI",
      GitHub: "AI-powered developer platform",
      GitLab:
        "The intelligent orchestration platform for the entire software lifecycle",
    });
  });
});

describe("resumes", () => {
  it("has exactly one default variant, polyglot, and unique ids", () => {
    expect(c.resumes.filter((v) => v.default).map((v) => v.id)).toEqual([
      "polyglot",
    ]);
    const ids = c.resumes.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("orders only flagship projects", () => {
    const flagshipSlugs = c.projects
      .filter((p) => p.tier === "flagship")
      .map((p) => p.slug);
    for (const v of c.resumes)
      for (const slug of v.projectOrder) expect(flagshipSlugs).toContain(slug);
  });

  it("uses the Polyglot summary as the site summary", () => {
    const polyglot = c.resumes.find((v) => v.default);
    expect(c.profile.summary).toBe(polyglot?.summary);
  });

  it("keeps file names distinct and PDF", () => {
    const names = c.resumes.map((v) => v.fileName);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names)
      expect(n).toMatch(/^Aryansh-Mahato-Resume[-A-Za-z]*\.pdf$/);
  });
});

describe("résumé summaries", () => {
  const sentences = (s: string) => s.split(/(?<=\.)\s/);

  it("tie nothing to the telecom engine that its case study does not", () => {
    for (const v of c.resumes)
      for (const s of sentences(v.summary).filter((x) => /telecom/i.test(x)))
        expect(s, v.id).not.toMatch(/Kafka|event-driven/i);
  });

  it("name the AWS certification level", () => {
    for (const v of c.resumes) {
      const hits = v.summary.match(/AWS Certified Solutions Architect.{0,13}/g);
      for (const h of hits ?? []) expect(h, v.id).toContain("(Associate)");
    }
  });

  it("credit the ingestion engine as the owner's own work in Polyglot", () => {
    const polyglot = c.resumes.find((v) => v.default);
    expect(polyglot?.summary).toContain(
      "Architected a telecom ingestion engine that processed over 750 million records",
    );
  });
});

describe("identity links", () => {
  it("Credly links the merged profile, not a badge", () => {
    expect(c.socials.find((s) => s.id === "credly")?.url).toBe(
      "https://www.credly.com/users/aryansh-mahato",
    );
  });

  it("the Claude badge uses its URL after the account merge", () => {
    expect(
      c.certifications.find((x) => x.name === "Claude Certified Architect")
        ?.url,
    ).toBe(
      "https://www.credly.com/badges/e50dd41c-996c-44d5-bc92-5e26150e7348",
    );
  });

  it("profile has an ISO country code for /resume.json", () => {
    expect(c.profile.countryCode).toBe("IN");
  });
});

describe("link-preview copy", () => {
  it("the site preview's eyebrow comes from content, not the image component", () => {
    expect(c.home.ogEyebrow).toBe("// tech lead");
    const src = readFileSync(
      join(process.cwd(), "src/app/opengraph-image.tsx"),
      "utf8",
    );
    expect(src).not.toContain("tech lead");
  });
});

describe("contact form", () => {
  it("offers real services, in order, without Technical Leadership", () => {
    const titles = c.services.map((s) => s.title);
    for (const s of c.contact.services) expect(titles).toContain(s);
    expect(c.contact.services).toEqual(
      titles.filter((t) => c.contact.services.includes(t)),
    );
    expect(c.contact.services).not.toContain("Technical Leadership");
    expect(c.contact.services).toEqual([
      "Full-Stack Development",
      "Cloud Architecture",
      "Architecture & Code Review",
      "Data & Scale",
      "AI-Assisted Engineering",
    ]);
  });

  it("has the agreed options with unique values", () => {
    const pairs = (l: { value: string; label: string }[]) =>
      l.map((o) => `${o.value}=${o.label}`);
    expect(pairs(c.contact.stages)).toEqual([
      "idea=Just an idea",
      "in-progress=In progress",
      "live=Live, needs help",
    ]);
    expect(pairs(c.contact.timelines)).toEqual([
      "asap=As soon as possible",
      "month=Within a month",
      "quarter=1-3 months",
      "exploring=Exploring",
    ]);
    expect(pairs(c.contact.engagements)).toEqual([
      "review=A short review",
      "ongoing=Ongoing support",
      "project=A full project",
    ]);
  });

  it("gives the email option and the form their own context", () => {
    expect(c.contact.intro).toBe(
      "Two ways to reach me. Both land in the same inbox.",
    );
    expect(c.contact.card).toEqual({
      tag: "Prefer to write?",
      title: "Email me directly",
      body: "Best for anything that needs more than a few choices.",
      copy: "Copy address",
      copied: "Copied",
      copyFailed: "Copy failed, use the button",
    });
    expect(c.contact.formTitle).toBe("Or use the quick form");
    expect(c.contact.formTag).toBe(
      "4 choices + your details · about 30 seconds",
    );
    expect(c.contact.nudge).toEqual({
      lead: "Prefer to write?",
      button: "Email me",
    });
    expect("emailButton" in c.contact).toBe(false);
  });

  it("has no availability wording or em dashes", () => {
    const text = collectStrings(c.contact).join("\n");
    expect(findDiscretionLeaks(text)).toEqual([]);
    expect(findEmDashes(text)).toBe(0);
  });
});
