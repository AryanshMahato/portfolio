/** Contact form names and states shared by the server and the browser. No content imports, so
 * the client bundle stays small. */

export type ContactField =
  | "service"
  | "stage"
  | "timeline"
  | "engagement"
  | "name"
  | "email"
  | "link"
  | "timezone";

export interface ContactValues {
  service: string;
  stage: string;
  timeline: string;
  engagement: string;
  name: string;
  email: string;
  link: string;
  timezone: string;
}

export const CONTACT_FIELDS: ContactField[] = [
  "service",
  "stage",
  "timeline",
  "engagement",
  "name",
  "email",
  "link",
  "timezone",
];

export type ContactState =
  | { status: "idle" }
  | { status: "sent" }
  | {
      status: "invalid";
      errors: Partial<Record<ContactField, string>>;
      values: ContactValues;
    }
  | { status: "tooFast" | "error" | "limit"; values: ContactValues };

/** The hidden field only bots fill in. An unusual name, so password managers leave it alone. */
export const HONEYPOT = "contact_ref_2";
/** Set to Date.now() by the form once it has hydrated. */
export const STARTED_AT = "startedAt";
/** Faster than this from page load to send is treated as a bot (or a very quick autofill). */
export const MIN_MS = 3000;
