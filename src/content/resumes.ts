import type { ResumesPageCopy, ResumeVariant } from "./types";

export const resumesPage: ResumesPageCopy = {
  eyebrow: "// résumés",
  title: "Résumés",
  intro:
    "Pick a focus. Every version is generated from the same source as this site, as a PDF and a Word file.",
  metaTitle: "Résumés",
  metaDescription:
    "Résumés of Aryansh Mahato, Tech Lead and Cloud Architect: Polyglot, Go and Backend (JavaScript) versions, as PDF and Word.",
  defaultBadge: "Default",
};

// Résumé variants. Every variant is generated from src/content by src/lib/resume.ts; nothing
// here is a new fact. Polyglot is the
// default (/resume) and its summary is also profile.summary.
export const resumes: ResumeVariant[] = [
  {
    id: "polyglot",
    label: "Polyglot",
    title: "Tech Lead | Full-Stack Engineer | Cloud Architect",
    summary:
      "Tech Lead with 7+ years building software end to end: services in TypeScript, Go, Python, C# and Java, frontends in React and Angular, and the AWS and Kubernetes platforms they run on. Currently leading cross-functional teams at SourceFuse Technologies as the engineer other seniors bring architecture problems and code reviews to. Architected a telecom ingestion engine that processed over 750 million records with 100% data integrity. Developer of the Quarter twice in 2025 and a reviewer and mentor on ARC by SourceFuse, an open-source framework. AWS Certified Solutions Architect (Associate) and Claude Certified Architect, with AI-assisted engineering built into everyday planning, testing and review.",
    focusTags: [],
    projectOrder: [
      "telecom-ingestion-engine",
      "partner-lifecycle-platform",
      "project-management-tool",
      "go-ecommerce-platform",
    ],
    fileName: "Aryansh-Mahato-Resume.pdf",
    default: true,
  },
  {
    id: "go",
    label: "Go",
    title: "Tech Lead | Backend Engineer (Go) | Cloud Architect",
    summary:
      "Tech Lead and backend engineer with 7+ years of experience, building high-throughput distributed systems in Go. Architected a telecom data ingestion engine in Go that processed over 750 million records with 100% data integrity, with Temporal for durable workflows and Go concurrency for throughput, and earlier built a Go and gRPC microservices e-commerce platform from the ground up. Leads cross-functional teams at SourceFuse Technologies, builds event-driven Kafka pipelines and owns the platform side too: AWS, Kubernetes, Helm and ArgoCD. Also ships TypeScript, Node.js and React, holds the AWS Certified Solutions Architect (Associate) and Claude Certified Architect certifications, and builds AI-assisted engineering into everyday planning, testing and review.",
    focusTags: ["go", "backend", "data", "cloud"],
    projectOrder: [
      "telecom-ingestion-engine",
      "go-ecommerce-platform",
      "partner-lifecycle-platform",
      "project-management-tool",
    ],
    fileName: "Aryansh-Mahato-Resume-Go.pdf",
  },
  {
    id: "backend-js",
    label: "Backend (JavaScript)",
    title:
      "Tech Lead | Backend Engineer (Node.js, TypeScript) | Cloud Architect",
    summary:
      "Tech Lead and backend engineer with 7+ years of experience in TypeScript and Node.js, from NestJS and LoopBack services to the AWS and Kubernetes platforms they run on. Led architecture and delivery of multiple global enterprise applications in TypeScript, Node.js, NestJS and React while managing a large cross-functional team at SourceFuse Technologies, and reviews and mentors on ARC by SourceFuse, an open-source meta-framework built on LoopBack. Designs data-heavy distributed systems, including a telecom ingestion engine that processed over 750 million records with 100% data integrity. Also works in Go, Python, C# and Java, holds the AWS Certified Solutions Architect (Associate) and Claude Certified Architect certifications, and builds AI-assisted engineering into everyday planning, testing and review.",
    focusTags: ["js", "backend", "data", "cloud"],
    projectOrder: [
      "partner-lifecycle-platform",
      "project-management-tool",
      "telecom-ingestion-engine",
      "go-ecommerce-platform",
    ],
    fileName: "Aryansh-Mahato-Resume-JavaScript.pdf",
  },
];
