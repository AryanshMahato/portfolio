import type { ContactCopy } from "./types";

export const contact: ContactCopy = {
  eyebrow: "// contact",
  intro: "Two ways to reach me. Both land in the same inbox.",
  metaTitle: "Contact",
  metaDescription:
    "Get in touch with Aryansh Mahato about full-stack builds, cloud architecture, reviews, data at scale or AI-assisted engineering.",
  card: {
    tag: "Prefer to write?",
    title: "Email me directly",
    body: "Best for anything that needs more than a few choices.",
    copy: "Copy address",
    copied: "Copied",
    copyFailed: "Copy failed, use the button",
  },
  formTitle: "Or use the quick form",
  formTag: "4 choices + your details · about 30 seconds",
  nudge: { lead: "Prefer to write?", button: "Email me" },
  // "Technical Leadership" is left out on purpose (owner decision): next to an ongoing option it
  // could read as side employment.
  services: [
    "Full-Stack Development",
    "Cloud Architecture",
    "Architecture & Code Review",
    "Data & Scale",
    "AI-Assisted Engineering",
  ],
  stages: [
    { value: "idea", label: "Just an idea" },
    { value: "in-progress", label: "In progress" },
    { value: "live", label: "Live, needs help" },
  ],
  timelines: [
    { value: "asap", label: "As soon as possible" },
    { value: "month", label: "Within a month" },
    { value: "quarter", label: "1-3 months" },
    { value: "exploring", label: "Exploring" },
  ],
  engagements: [
    { value: "review", label: "A short review" },
    { value: "ongoing", label: "Ongoing support" },
    { value: "project", label: "A full project" },
  ],
  legends: {
    service: "What do you need help with?",
    stage: "Where is it now?",
    timeline: "When?",
    engagement: "Kind of help",
  },
  labels: {
    name: "Name",
    email: "Email",
    link: "Company or project link",
    linkHint: "Optional",
    timezone: "Your time zone",
  },
  privacy: "Your details are only used to reply to you.",
  send: "Send",
  sending: "Sending…",
  success: {
    title: "Thanks, it's on its way.",
    body: "I read every message and reply by email.",
  },
  errors: {
    required: "Pick one.",
    name: "Add your name (up to 100 characters).",
    email: "Add one email address I can reply to.",
    link: "Use a full link starting with https://, or leave it empty.",
    timezone: "Pick your time zone.",
    tooFast:
      "That was quick. Please check your answers and send again in a moment.",
    error:
      "Your message didn't go through. Please try the email button instead; your answers are still here.",
    limit:
      "The form can't take more messages right now. Please use the email button instead; your answers are still here.",
  },
};
