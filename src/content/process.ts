import type { ProcessStep } from "./types";

export const process: ProcessStep[] = [
  {
    kicker: "understand",
    title: "Discovery",
    description: "Get to the real problem before anyone writes code.",
    checklist: [
      "Talk to the people who own the problem",
      "Map constraints, scale and risks",
      "Agree what success looks like",
    ],
    outcome: "A problem worth solving, clearly stated",
  },
  {
    kicker: "design",
    title: "Architecture",
    description:
      "Choose the shape of the system and write the trade-offs down.",
    checklist: [
      "System and data design",
      "Build-vs-buy and tech choices",
      "Written design, reviewed by the team",
    ],
    outcome: "An architecture the team can defend",
  },
  {
    kicker: "plan",
    title: "Planning",
    description: "Turn the design into small, testable steps.",
    checklist: [
      "Milestones and task breakdown",
      "Written plans for people and agents",
      "Risk and priority mapping",
    ],
    outcome: "A plan anyone can pick up",
  },
  {
    kicker: "build",
    title: "Delivery",
    description: "Tests first, AI in the loop, reviews on every change.",
    checklist: [
      "TDD with coding agents",
      "Code review standards",
      "CI on every commit",
    ],
    outcome: "Working software, verified",
  },
  {
    kicker: "ship",
    title: "Platform",
    description: "Ship on a platform that keeps running.",
    checklist: [
      "AWS and Kubernetes",
      "GitOps with Helm and ArgoCD",
      "Observability from day one",
    ],
    outcome: "In production, safely",
  },
  {
    kicker: "lead",
    title: "Team",
    description: "Grow the team while the product grows.",
    checklist: [
      "Mentoring and pairing",
      "Standards the team owns",
      "Unblocking the hard problems",
    ],
    outcome: "A team that ships without me in the room",
  },
];
