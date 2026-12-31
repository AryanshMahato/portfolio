import {
  contactBody,
  contactSubject,
  readContact,
  validateContact,
} from "@/lib/contact";
import {
  type ContactState,
  HONEYPOT,
  MIN_MS,
  STARTED_AT,
} from "@/lib/contact-fields";
import type { Sender } from "@/lib/email";

export type { ContactState } from "@/lib/contact-fields";
export { HONEYPOT, MIN_MS, STARTED_AT } from "@/lib/contact-fields";

export interface ContactDeps {
  send: Sender;
  now: () => number;
  to: string;
  from: string;
}

/** The contact form's server logic, free of Next so it can be tested directly. */
export async function handleContact(
  fd: FormData,
  deps: ContactDeps,
): Promise<ContactState> {
  // Bots learn nothing: the trap answers like a real send.
  if (String(fd.get(HONEYPOT) ?? "").trim()) return { status: "sent" };
  const values = readContact(fd);
  const started = Number(fd.get(STARTED_AT));
  if (
    !Number.isFinite(started) ||
    started <= 0 ||
    deps.now() - started < MIN_MS
  )
    return { status: "tooFast", values };
  const check = validateContact(values);
  if (!check.ok) return { status: "invalid", errors: check.errors, values };
  let result: Awaited<ReturnType<Sender>>;
  try {
    result = await deps.send({
      to: deps.to,
      from: deps.from,
      replyTo: values.email,
      subject: contactSubject(values),
      text: contactBody(values, new Date(deps.now())),
    });
  } catch {
    return { status: "error", values };
  }
  if (result.ok) return { status: "sent" };
  return { status: result.reason === "limit" ? "limit" : "error", values };
}
