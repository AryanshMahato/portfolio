import type { Experience } from "./types";

// Highlights follow the owner's own résumé, tightened to verb + scope + result with the same
// facts, plus the owner-corrected ARC bullet and the AI bullets the owner approved for the
// résumés.
// Awards live in achievements.ts, not here.
export const experience: Experience[] = [
  {
    company: "SourceFuse Technologies",
    role: "Technical Lead",
    start: "2022-12",
    end: null,
    highlights: [
      {
        text: "Architected and led a high-throughput data ingestion engine for the telecom domain that processed over 750 million records with 100% data integrity, delivering the curated data that feeds the client's AI and analytics models.",
        tags: ["leadership", "data", "backend", "go", "ai"],
      },
      {
        text: "Leading the architecture of a new, confidential AI-powered product at SourceFuse, from data design through to production delivery.",
        tags: ["ai", "leadership"],
      },
      {
        text: "Orchestrated long-running distributed workflows with Temporal for durable state management, reliable execution and fault tolerance.",
        tags: ["data", "backend"],
      },
      {
        text: "Built a scalable event-driven streaming pipeline on Kafka and tuned it to sustain heavy ingestion loads.",
        tags: ["data", "backend"],
      },
      {
        text: "Raised system throughput with Go concurrency patterns and careful state-transition design, keeping responses low-latency at scale.",
        tags: ["go", "backend"],
      },
      {
        text: "Led architecture and delivery of multiple global enterprise applications for international clients in TypeScript, Node.js, NestJS and React, managing a large cross-functional engineering team.",
        tags: ["leadership", "js", "backend", "frontend", "react"],
      },
      {
        text: "Designed and built cloud-native microservices infrastructure on AWS (EKS, RDS, S3, Lambda), with Kubernetes and Helm for orchestration and ArgoCD for GitOps continuous deployment.",
        tags: ["cloud"],
      },
      {
        text: "Improved performance and scalability across backend APIs and React and Next.js frontends through architectural refactoring and engineering best practices.",
        tags: ["leadership", "backend", "frontend", "react", "js"],
      },
      {
        text: "Established team-wide engineering standards (code review, testing guidelines and CI/CD pipelines), raising delivery velocity and code quality.",
        tags: ["leadership"],
      },
      {
        text: "Brought AI-assisted engineering into the team's workflow: coding agents working from written plans, reusable skills and tests written first, with every change reviewed by an engineer.",
        tags: ["ai", "leadership"],
      },
      {
        text: "Contributed to ARC by SourceFuse, an open-source meta-framework built on LoopBack, through architecture suggestions, code reviews and mentoring.",
        tags: ["leadership", "js", "backend"],
      },
    ],
    tech: [
      "Go",
      "Temporal",
      "Kafka",
      "TypeScript",
      "Node.js",
      "NestJS",
      "React",
      "AWS",
      "Kubernetes",
      "Helm",
      "ArgoCD",
    ],
  },
  {
    company: "Techgrit",
    role: "Senior Software Engineer",
    start: "2022-08",
    end: "2022-12",
    highlights: [
      {
        text: "Built a high-performance .NET and C# desktop application for the construction industry that batch-converts large files between industry-standard formats.",
        tags: ["dotnet", "backend"],
      },
      {
        text: "Engineered the core file-processing pipeline for memory efficiency and high throughput on large file volumes.",
        tags: ["dotnet", "backend"],
      },
    ],
    tech: [".NET", "C#"],
  },
  {
    company: "Custiv",
    role: "Senior Software Engineer",
    start: "2022-02",
    end: "2022-08",
    highlights: [
      {
        text: "Led end-to-end architecture and development of a cross-platform supply chain management desktop application in Electron, React and Node.js.",
        tags: ["leadership", "frontend", "react", "js"],
      },
      {
        text: "Built production modules for inventory tracking, logistics coordination and vendor management, shipped on Windows and macOS.",
        tags: ["frontend", "js"],
      },
      {
        text: "Owned the full feature lifecycle from technical design to deployment, working closely with product and design stakeholders.",
        tags: ["leadership"],
      },
    ],
    tech: ["Electron", "React", "Node.js"],
  },
  {
    company: "AffordMedical Technologies",
    role: "Software Engineer",
    start: "2020-11",
    end: "2022-02",
    highlights: [
      {
        text: "Built a production microservices e-commerce platform from the ground up in Go and gRPC on PostgreSQL, covering product catalog, cart, checkout and payment integration.",
        tags: ["go", "backend"],
      },
      {
        text: "Designed service contracts and inter-service communication patterns for high availability and low-latency responses across distributed services.",
        tags: ["go", "backend"],
      },
      {
        text: "Worked with product, QA and DevOps teams to deliver features reliably and on schedule.",
        tags: ["leadership"],
      },
    ],
    tech: ["Go", "gRPC", "PostgreSQL", "Microservices"],
  },
  {
    company: "Craftveda",
    role: "Software Engineer",
    start: "2020-04",
    end: "2020-11",
    highlights: [
      {
        text: "Developed a telemedicine application in React, Node.js and MongoDB that connects doctors and patients for online appointments and virtual consultations.",
        tags: ["frontend", "react", "js", "backend"],
      },
      {
        text: "Implemented real-time scheduling, notifications and session management end to end.",
        tags: ["backend", "js"],
      },
    ],
    tech: ["React", "Node.js", "MongoDB"],
  },
  {
    company: "Freelance",
    role: "Freelance Software Engineer",
    start: "2019-06",
    end: "2020-04",
    highlights: [
      {
        text: "Built web applications for independent clients, end to end.",
        tags: ["js", "frontend", "backend"],
      },
    ],
    tech: [],
  },
];
