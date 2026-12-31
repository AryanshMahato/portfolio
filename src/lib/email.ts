/** Sending email through Resend's HTTP API (free tier). Shared by contact and, later, booking. */

export interface EmailMessage {
  to: string;
  from: string;
  replyTo: string;
  subject: string;
  text: string;
}

export type SendResult =
  | { ok: true }
  | { ok: false; reason: "limit" | "error" | "unconfigured" };

export type Sender = (m: EmailMessage) => Promise<SendResult>;

/** A sender bound to a Resend key. Never logs the key or the message. */
export function resendSender(
  apiKey: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Sender {
  return async (m) => {
    if (!apiKey) return { ok: false, reason: "unconfigured" };
    try {
      const res = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: m.from,
          to: [m.to],
          reply_to: m.replyTo,
          subject: m.subject,
          text: m.text,
        }),
      });
      if (res.ok) return { ok: true };
      // 429 covers both Resend's per-second rate limit and its daily quota.
      return { ok: false, reason: res.status === 429 ? "limit" : "error" };
    } catch {
      return { ok: false, reason: "error" };
    }
  };
}

/** The sender for this deployment: an empty or missing RESEND_API_KEY sends nothing. */
export function defaultSender(): Sender {
  return resendSender(process.env.RESEND_API_KEY || undefined);
}
