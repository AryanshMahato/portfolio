import type { Project } from "./types";

// A project is promoted to `tier: "flagship"` only once its caseStudy passes
// caseStudyProblems(); see src/content/CLAUDE.md.
export const projects: Project[] = [
  {
    slug: "telecom-ingestion-engine",
    title: "Telecom Ingestion Engine",
    org: "SourceFuse Technologies",
    summary:
      "Architected a high-throughput ingestion engine for the telecom domain that processed 750M+ records with 100% data integrity: every pipeline is a config built in a web app, and Temporal schedules and runs the work durably.",
    tech: [
      "Go",
      "Temporal",
      "Kubernetes",
      "Distributed Systems",
      "CI/CD",
      "GitOps",
    ],
    tier: "flagship",
    caseStudy: {
      period: { start: "2026-02", end: "2026-11" },
      role: "Tech Lead",
      teamSize: "14 people: 6 engineers, 4 QA, 2 DevOps and 2 product managers",
      metrics: [
        { value: "750M+", label: "records ingested" },
        { value: "100%", label: "data integrity, zero records lost" },
        { value: "99.999%", label: "uptime in production" },
        { value: "100%", label: "JSON-driven, zero hardcoded pipelines" },
      ],
      problem:
        "Hundreds of millions of records had to move from a data warehouse, through computation, into a relational database on a tight, recurring schedule, without losing or duplicating a single record. The real challenge was that nothing could be hardcoded: sources, destinations, compute logic and even the schedule all had to be defined in configuration, so the platform could evolve without a code change or a deployment.",
      myPart: [
        "Designed the configuration flow at the heart of the platform: users build pipeline configs in a web app, and the config manager stores and versions them, builds the JSON on apply, publishes it to blob storage and pushes it to every service at once, so a change needs no deployment.",
        "Designed and built the orchestration on Temporal: the adapter and compute services register as workers with their schedules, and Temporal starts every workflow on its tick, owning task distribution and lifecycle end to end.",
        "Built the adapter service, which pulls each configured store on its schedule and hands the compute service one batch per window, each table closed with an end-of-file marker, so a new source is configuration, not a new pipeline.",
        "Led a 14-person cross-functional team and stayed hands-on across every part of the system, including the compute engines, setting the architecture and reviewing every critical path.",
        "Built the delivery and test pipeline: every change is linted, unit and integration tested, built into an image and deployed through GitOps, then the test harness pushes test configs through the config manager, checks the output and performance metrics of every service, verifies record counts and runs chaos tests. Security pipelines (static analysis, dependency and container image scanning) gate every release.",
      ],
      hardParts: [
        {
          title: "Volume inside a fixed window",
          detail:
            "Hundreds of millions of records had to land inside every scheduled window, every time. The adapter batches data per window and closes each table with an end-of-file marker, so compute starts the moment a window closes, and the work runs as parallel Temporal activities with bounded Go worker pools and back-pressure, so throughput scales out without overwhelming the source or the database.",
        },
        {
          title: "Total configurability without chaos",
          detail:
            "When everything is JSON, a bad config is a production incident. Configs are schema-validated and versioned in the config manager, which rejects an invalid one before it is applied, and the test harness sends its test configs down the same path, so flexibility never costs reliability.",
        },
        {
          title: "Task distribution and scaling",
          detail:
            "Long-running work had to spread evenly across workers and survive crashes mid-flight. Temporal task queues distribute the load, workers scale horizontally on queue depth, and every step resumes from its last checkpoint instead of starting over.",
        },
        {
          title: "Zero data loss, zero duplicates",
          detail:
            "Retries are inevitable at this scale. Idempotent writes, deduplication keys and per-run reconciliation of source and destination counts guarantee exactly-once results even when individual steps run more than once.",
        },
      ],
      outcome: [
        "Replaced manual data transfers and hand-run computations with a fully automated, self-healing platform that runs on schedule with no human in the loop.",
        "New pipelines are now configuration, not code: onboarding a new source or destination went from weeks of engineering to hours.",
        "The engine is domain-agnostic by design, so it is reusable well beyond telecom for any high-volume ingestion and compute workload.",
      ],
      learnings:
        "Durable orchestration changes how you design for failure: with Temporal, crashes and retries become routine events instead of incidents. I would make configuration a first-class product even earlier, with its own schema, versioning and validation tooling from day one, because at 100% configurability the config is the codebase.",
      diagram: "telecom-ingestion-engine",
      series:
        "Pipelines as Configuration: Building a JSON-Driven Ingestion Engine with Temporal and Go",
    },
    metrics: [
      { value: "750M+", label: "records ingested" },
      { value: "100%", label: "data integrity" },
    ],
    points: [
      "Temporal for durable workflow orchestration",
      "Pipelines built and applied as configs, no deploy",
      "Go concurrency tuned for extreme scale",
    ],
    focus: ["leadership", "data", "go"],
    preview: "telecom-ingestion-engine.preview",
  },
  {
    slug: "partner-lifecycle-platform",
    title: "Partner Lifecycle Platform",
    org: "SourceFuse Technologies",
    summary:
      "Led a large cross-functional team delivering a global enterprise application for international clients, on cloud-native microservices running on AWS and Kubernetes with GitOps delivery.",
    tech: [
      "TypeScript",
      "Node.js",
      "NestJS",
      "React",
      "AWS",
      "Kubernetes",
      "Helm",
      "ArgoCD",
    ],
    tier: "flagship",
    caseStudy: {
      period: { start: "2024-12", end: "2026-02" },
      role: "Tech Lead",
      teamSize:
        "21 people: 10 engineers, 6 QA, 3 DevOps and 2 product managers",
      metrics: [
        { value: "21", label: "engineers, QA, DevOps and product led" },
        {
          value: "3",
          label: "enterprise platforms integrated: CRM, issue tracker and BI",
        },
        {
          value: "1",
          label: "portal replacing scattered tools and offline back-and-forth",
        },
        { value: "70%", label: "faster company profile loads" },
      ],
      problem:
        "Partner relationships were run across scattered tools: contracts negotiated over offline back-and-forth between the business, partners and legal teams, deals tracked in a CRM, work tracked in an issue tracker, and reporting somewhere else again. There was no single place to see a partner, its contracts and its deals, so every negotiation was slow, hard to audit and easy to lose track of.",
      myPart: [
        "Led a 21-person team through design, architecture and delivery of a global, multi-module enterprise platform covering partner profiles, contract management and the full deal lifecycle.",
        "Partnered with DevOps to design and ship the cloud-native platform: NestJS microservices on AWS EKS with Helm, and GitOps delivery through ArgoCD.",
        "Worked closely with product owners to shape the roadmap, turning loosely defined business processes into clear, buildable requirements.",
        "Owned the integration strategy with neighbouring products and enterprise systems: the issue tracker for contract reviews with legal, the CRM for deals and the BI platform for analytics.",
      ],
      hardParts: [
        {
          title: "Integrating apps owned by other teams",
          detail:
            "Every integration depended on a team with its own roadmap and priorities. Agreeing API contracts up front, building against mocks and running a shared integration cadence kept everyone moving in parallel instead of blocking each other.",
        },
        {
          title: "Company profile performance",
          detail:
            "The profile aggregates data from many services and grew heavy as partners scaled. Read-optimised aggregation, caching and lazy-loaded sections cut load times by 70% without changing the user experience.",
        },
        {
          title: "A full contract lifecycle",
          detail:
            "Drafting, comments, revisions, approvals and signing, each with its own rules. A versioned, state-driven workflow keeps every round of negotiation traceable, with two-way sync to the issue tracker so legal reviews happen where legal already works.",
        },
        {
          title: "Consistency across systems of record",
          detail:
            "Deals live in the CRM, reviews in the issue tracker and metrics in the BI platform. Idempotent, retry-safe sync with scheduled reconciliation keeps all of them in agreement, even when an external system is slow or down.",
        },
      ],
      outcome: [
        "Centralised partner profiles, contracts and deals in one portal, replacing scattered tools and offline email chains with a single, auditable source of truth.",
        "Contract negotiation, from first draft to signature, now happens in one tracked flow, with legal reviews and deal data flowing automatically between systems.",
        "Leadership gets live partner and deal analytics through the BI integration instead of manually compiled reports.",
      ],
      learnings:
        "In integration-heavy systems, the API contract is the project plan: agree it first, mock it immediately and the teams can move in parallel. I would also design read models for heavy, aggregated screens like the company profile from day one, rather than optimising them later.",
      diagram: "partner-lifecycle-platform",
      series:
        "Integration-First Architecture: Building Enterprise Platforms That Play Well with Others",
    },
    points: [
      "NestJS services and a React frontend",
      "AWS EKS with Helm",
      "GitOps delivery with ArgoCD",
    ],
    focus: ["leadership", "frontend", "backend", "cloud"],
    preview: "partner-lifecycle-platform.preview",
  },
  {
    slug: "project-management-tool",
    title: "Project Management Tool",
    org: "SourceFuse Technologies",
    summary:
      "Led the team that built a project management tool for high-level task tracking, resource management and P/L graphs, used by PMs to run their projects and presented to senior leadership in internal reviews.",
    tech: ["TypeScript", "React", "Node.js", "PostgreSQL", "AWS"],
    tier: "flagship",
    caseStudy: {
      period: { start: "2023-12", end: "2024-12" },
      role: "Tech Lead",
      teamSize: "19 people: 12 engineers, 4 QA, 2 DevOps and 1 product manager",
      metrics: [
        { value: "19", label: "engineers, QA, DevOps and product led" },
        {
          value: "6",
          label:
            "modules in one tool: tasks, resources, accounting, RAID, audits, feedback",
        },
        {
          value: "3",
          label: "personas served: managers, tech leads and leadership",
        },
        { value: "Hours → minutes", label: "to prepare leadership reviews" },
      ],
      problem:
        "Managers ran their projects across spreadsheets and disconnected tools: tasks in one place, resource allocation in another, financials and RAID logs (risks, assumptions, issues and dependencies) somewhere else. Nobody had a single, trustworthy view of a project's health, and preparing P/L figures for leadership reviews meant hours of manual compilation.",
      myPart: [
        "Led a 19-person team from first design to production, owning the architecture and delivery of every module.",
        "Designed a modular domain model covering tasks, resources, accounting, RAID logs, audits and feedback, so each module could be built and shipped independently by its own squad.",
        "Designed fine-grained role-based access so managers, tech leads and leadership each see exactly what they need, with sensitive financial data locked down by role.",
        "Set the engineering standards for the project (code reviews, testing guidelines and CI/CD), and worked with the product manager to turn management processes into a clear, usable product.",
      ],
      hardParts: [
        {
          title: "One tool, many personas",
          detail:
            "Managers, tech leads and leadership need very different views of the same data. A role and permission model enforced at the API keeps financials and feedback visible only to the right people, while sharing one data model underneath.",
        },
        {
          title: "Resource allocation across projects",
          detail:
            "People work on several projects at once, so utilisation and availability must be correct across all of them. Allocation rules prevent overbooking and surface conflicts before they reach a project plan.",
        },
        {
          title: "Financials leadership can trust",
          detail:
            "P/L graphs drive real decisions, so the numbers had to be exact and fast. Server-side aggregation produces consistent figures for every chart and report, and they stay quick as data grows.",
        },
        {
          title: "Audits and feedback with a trail",
          detail:
            "Audits and team feedback need history, not just the latest state. Every change is recorded, so any review can show who changed what and when.",
        },
      ],
      outcome: [
        "Replaced spreadsheets and scattered tools with a single source of truth for project health, resources and financials.",
        "Managers and tech leads now run their projects and teams from one place, and audits and feedback are tracked instead of living in documents.",
        "P/L graphs and project health reports are generated on demand and presented directly to senior leadership in internal reviews.",
      ],
      learnings:
        "Internal tools succeed or fail on adoption, so I would put real managers in front of early builds even sooner. Designing the permission model first paid off: every new module slotted into it instead of needing its own access rules.",
      diagram: "project-management-tool",
      series: "Building Internal Platforms People Actually Use",
    },
    points: [
      "High-level task tracking",
      "Resource management",
      "P/L graphs for internal reviews",
    ],
    focus: ["leadership", "frontend", "backend"],
    preview: "project-management-tool.preview",
  },
  {
    slug: "go-ecommerce-platform",
    title: "Go E-commerce Platform",
    org: "AffordMedical Technologies",
    summary:
      "Built a production-grade microservices e-commerce platform from the ground up in Go and gRPC, covering catalog, cart, checkout and payments on PostgreSQL.",
    tech: ["Go", "gRPC", "PostgreSQL", "Microservices"],
    tier: "flagship",
    caseStudy: {
      period: { start: "2020-11", end: "2022-02" },
      role: "Software Engineer, core backend",
      teamSize: "6 engineers across backend, frontend and QA",
      metrics: [
        { value: "0 → 1", label: "built from the ground up to production" },
        {
          value: "4",
          label: "core domains: catalog, cart, checkout and payments",
        },
        { value: "100%", label: "typed service contracts over gRPC" },
        { value: "<100ms", label: "p95 API response time" },
      ],
      problem:
        "The business needed its own production e-commerce platform, built from scratch: product catalog, cart, checkout and payments, all reliable enough to take real orders and real money. It had to stay fast and available while each part of the system evolved independently.",
      myPart: [
        "Built the platform from the ground up as Go microservices, covering catalog, cart, checkout and payment integration on PostgreSQL.",
        "Designed the gRPC service contracts and inter-service communication patterns, giving every service a typed, versioned API and keeping latency low across the system.",
        "Integrated the external payment provider, making checkout safe to retry and payments impossible to double-charge.",
        "Worked across product, QA and DevOps to ship features reliably and on schedule.",
      ],
      hardParts: [
        {
          title: "Service boundaries from day one",
          detail:
            "Splitting a new product into services too early or too late both hurt. Boundaries follow the business domains (catalog, cart, checkout, payments), so each service owns its data and can change on its own.",
        },
        {
          title: "Payments that never double-charge",
          detail:
            "Networks fail mid-payment. Idempotency keys and explicit order states make every checkout step safe to retry.",
        },
        {
          title: "Low latency across many hops",
          detail:
            "A single page can touch several services. gRPC with protobuf contracts, connection reuse and tuned PostgreSQL queries keep the end-to-end path fast.",
        },
      ],
      outcome: [
        "Took the platform from an empty repository to production, handling the full journey from browsing to payment.",
        "Left a clean, contract-first service architecture that new features plug into without rewriting existing services.",
      ],
      learnings:
        "Contract-first design with protobuf made the services easy to evolve and test in isolation. I would add distributed tracing from the first service, not the fifth, because debugging across hops without it is guesswork.",
      diagram: "go-ecommerce-platform",
      series: "Microservices in Go: From First Commit to Production",
    },
    points: [
      "Catalog, cart, checkout and payments",
      "gRPC service contracts",
      "PostgreSQL storage",
    ],
    focus: ["go", "backend"],
    preview: "go-ecommerce-platform.preview",
  },
  {
    slug: "arc-by-sourcefuse",
    title: "ARC by SourceFuse (open source)",
    org: "SourceFuse Technologies",
    summary:
      "Contributed architecture suggestions, code reviews and mentoring to ARC, SourceFuse's open-source meta-framework built on LoopBack.",
    tech: ["LoopBack", "Node.js", "TypeScript"],
    tier: "card",
  },
  {
    slug: "construction-file-processing",
    title: "Construction File Processing",
    org: "Techgrit",
    summary:
      "High-performance .NET desktop application for the construction industry, batch-converting large files across industry-standard formats with a memory-efficient processing pipeline.",
    tech: [".NET", "C#"],
    tier: "card",
  },
  {
    slug: "supply-chain-management",
    title: "Supply Chain Management",
    org: "Custiv",
    summary:
      "Led architecture and development of a cross-platform Electron app for inventory tracking, logistics coordination and vendor management, shipped on Windows and macOS.",
    tech: ["Electron", "React", "Node.js"],
    tier: "card",
  },
  {
    slug: "telemedicine-app",
    title: "Telemedicine App",
    org: "Craftveda",
    summary:
      "Telemedicine application connecting doctors and patients for online appointments and virtual consultations, with real-time scheduling and notifications.",
    tech: ["React", "Node.js", "MongoDB"],
    tier: "card",
  },
];
