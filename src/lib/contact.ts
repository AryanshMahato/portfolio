import { type ContactOption, contact, profile } from "@/content";

import {
  CONTACT_FIELDS,
  type ContactField,
  type ContactValues,
} from "@/lib/contact-fields";

export type { ContactField, ContactValues } from "@/lib/contact-fields";
export { CONTACT_FIELDS };

/** A form value as a single line: control characters (CR, LF, NUL, tab) removed or spaced. */
export function cleanField(v: FormDataEntryValue | null): string {
  if (typeof v !== "string") return "";
  return v
    .replace(/[\t\r\n]+/g, " ")
    .replace(/\p{Cc}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function readContact(fd: FormData): ContactValues {
  const out = {} as ContactValues;
  for (const f of CONTACT_FIELDS) out[f] = cleanField(fd.get(f));
  return out;
}

export function isTimeZone(zone: string): boolean {
  if (!zone) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

const labelOf = (list: ContactOption[], value: string) =>
  list.find((o) => o.value === value)?.label ?? value;

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

function isHttpUrl(link: string): boolean {
  try {
    const u = new URL(link);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/** Every answer checked against content: nothing the browser sends is trusted. */
export function validateContact(
  v: ContactValues,
): { ok: true } | { ok: false; errors: Partial<Record<ContactField, string>> } {
  const e = contact.errors;
  const errors: Partial<Record<ContactField, string>> = {};
  const choice = (field: ContactField, allowed: string[]) => {
    if (!allowed.includes(v[field])) errors[field] = e.required;
  };
  choice("service", contact.services);
  choice(
    "stage",
    contact.stages.map((o) => o.value),
  );
  choice(
    "timeline",
    contact.timelines.map((o) => o.value),
  );
  choice(
    "engagement",
    contact.engagements.map((o) => o.value),
  );
  if (v.name.length < 1 || v.name.length > 100) errors.name = e.name;
  if (v.email.length > 200 || !EMAIL.test(v.email)) errors.email = e.email;
  if (v.link && (v.link.length > 200 || !isHttpUrl(v.link)))
    errors.link = e.link;
  if (!isTimeZone(v.timezone)) errors.timezone = e.timezone;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true };
}

/** Minutes east of UTC for `zone` at `at`. */
function offsetMinutes(zone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(at);
  const n = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const wall = Date.UTC(
    n("year"),
    n("month") - 1,
    n("day"),
    n("hour"),
    n("minute"),
  );
  const utc = Math.floor(at.getTime() / 60000) * 60000;
  return Math.round((wall - utc) / 60000);
}

/** "Europe/Berlin, 4h30 behind you": the visitor's zone against the owner's, on `at`. */
export function zoneOffsetText(zone: string, home: string, at: Date): string {
  const diff = offsetMinutes(zone, at) - offsetMinutes(home, at);
  if (diff === 0) return `${zone}, same time as you`;
  const abs = Math.abs(diff);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const gap = m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
  return `${zone}, ${gap} ${diff < 0 ? "behind" : "ahead of"} you`;
}

function linkHost(link: string): string {
  try {
    return new URL(link).host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** "Contact: Cloud Architecture · Live, needs help · As soon as possible · Jane (acme.com)". */
export function contactSubject(v: ContactValues): string {
  const host = v.link ? linkHost(v.link) : "";
  return [
    `Contact: ${v.service}`,
    labelOf(contact.stages, v.stage),
    labelOf(contact.timelines, v.timeline),
    host ? `${v.name} (${host})` : v.name,
  ].join(" · ");
}

/** The plain-text email the owner receives. */
export function contactBody(v: ContactValues, at: Date): string {
  const l = contact.legends;
  return [
    `${l.service} ${v.service}`,
    `${l.stage} ${labelOf(contact.stages, v.stage)}`,
    `${l.timeline} ${labelOf(contact.timelines, v.timeline)}`,
    `${l.engagement}: ${labelOf(contact.engagements, v.engagement)}`,
    "",
    `${contact.labels.name}: ${v.name}`,
    `${contact.labels.email}: ${v.email}`,
    `${contact.labels.link}: ${v.link || "(none)"}`,
    `${contact.labels.timezone}: ${zoneOffsetText(v.timezone, profile.timezone, at)}`,
    "",
    "Sent from the contact form on aryansh.dev. Reply to answer them directly.",
    "",
  ].join("\n");
}
