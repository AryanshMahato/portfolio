import { describe, expect, it } from "vitest";
import { type EmailMessage, resendSender } from "./email";

const msg: EmailMessage = {
  to: "owner@example.com",
  from: "Site <form@example.com>",
  replyTo: "jane@acme.com",
  subject: "Contact: X",
  text: "body",
};

function fakeFetch(status: number | "reject") {
  const calls: { url: string; init: RequestInit }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (status === "reject") throw new Error("network down");
    return new Response("{}", { status });
  }) as unknown as typeof fetch;
  return { f, calls };
}

describe("resendSender", () => {
  it("posts the message to Resend with the key", async () => {
    const { f, calls } = fakeFetch(200);
    expect(await resendSender("k", f)(msg)).toEqual({ ok: true });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://api.resend.com/emails");
    expect(calls[0].init.method).toBe("POST");
    const headers = new Headers(calls[0].init.headers);
    expect(headers.get("authorization")).toBe("Bearer k");
    expect(headers.get("content-type")).toBe("application/json");
    expect(JSON.parse(String(calls[0].init.body))).toEqual({
      from: msg.from,
      to: [msg.to],
      reply_to: msg.replyTo,
      subject: msg.subject,
      text: msg.text,
    });
  });

  it("reports Resend's rate and quota limits as a limit", async () => {
    expect(await resendSender("k", fakeFetch(429).f)(msg)).toEqual({
      ok: false,
      reason: "limit",
    });
  });

  it("reports other failures as errors", async () => {
    for (const s of [400, 500, "reject"] as const)
      expect(await resendSender("k", fakeFetch(s).f)(msg), String(s)).toEqual({
        ok: false,
        reason: "error",
      });
  });

  it("does nothing without a key", async () => {
    const { f, calls } = fakeFetch(200);
    expect(await resendSender(undefined, f)(msg)).toEqual({
      ok: false,
      reason: "unconfigured",
    });
    expect(await resendSender("", f)(msg)).toEqual({
      ok: false,
      reason: "unconfigured",
    });
    expect(calls).toHaveLength(0);
  });
});
