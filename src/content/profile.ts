import { resumes } from "./resumes";
import type { Profile } from "./types";

export const profile: Profile = {
  name: "Aryansh Mahato",
  title: "Tech Lead · Full-Stack & Cloud Architect",
  headline:
    "I lead engineering teams, and I'm the engineer other seniors bring their hardest problems to.",
  subheadline:
    "I build software end to end: services and frontends in whatever the problem needs, down to the AWS and Kubernetes platforms they run on, with AI built into how my teams and I work.",
  metaDescription:
    "Aryansh Mahato, Tech Lead building full-stack software and cloud platforms on AWS and Kubernetes, with AI-assisted engineering.",
  summary: resumes[0].summary,
  about: [
    "I lead engineering teams at SourceFuse, and I'm the person other senior engineers come to when a problem gets hard: architecture decisions, debugging the tricky parts, and code reviews. That extends to open source: I contribute architecture suggestions, code reviews and mentoring to ARC by SourceFuse, the open-source meta-framework built on LoopBack.",
    "I build across the whole stack. JavaScript/TypeScript and Go are where I'm strongest, and I also work in Python, C# and Java, and with most major frontend frameworks (React, Angular, Svelte, Vue and more). Below the application, I design the AWS and Kubernetes platforms it runs on, with GitOps delivery through Helm and ArgoCD.",
    "AI is part of how I engineer, not a shortcut around it. I work with coding agents through written plans, reusable skills and tests written first, so the output is reviewed, tested software, never vibe-coded. I'm a Claude Certified Architect and an AWS Certified Solutions Architect.",
  ],
  email: "contact@aryansh.dev",
  url: "https://aryansh.dev",
  timezone: "Asia/Kolkata",
  timezoneLabel: "IST (UTC+5:30)",
  timezoneShort: "IST",
  handle: "aryansh.mahato",
  region: "ap-south-1",
  workRegions: ["EU", "US", "AUS", "JP"],
  location: "India",
  countryCode: "IN",
};
