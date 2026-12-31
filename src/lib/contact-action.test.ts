import { describe, expect, it } from "vitest";
import { contactSubject } from "./contact";
import { HONEYPOT, handleContact, STARTED_AT } from "./contact-action";
import type { EmailMessage, SendResult } from "./email";

const NOW = 1_800_000_000_000;

function valid(patch: Record<string, string> = {}): FormData {
  const fd = new FormData();
  const fields: Record<string, string> = {
    service: "Cloud Architecture",
    stage: "live",
    timeline: "asap",
    engagement: "review",
    name: "Jane",
    email: "jane@acme.com",
    link: "https://acme.com",
    timezone: "Europe/Berlin",
    [STARTED_AT]: String(NOW - 10_000),
    [HONEYPOT]: "",
    ...patch,
  };
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

function deps(result: SendResult = { ok: true }) {
  const sent: EmailMessage[] = [];
  return {
    sent,
    deps: {
      send: async (m: EmailMessage) => {
        sent.push(m);
        return result;
      },
      now: () => NOW,
      to: "owner@example.com",
      from: "Site <form@example.com>",
    },
  };
}

describe("handleContact", () => {
  it("pretends to succeed for bots that fill the hidden field", async () => {
    const d = deps();
    expect(await handleContact(valid({ [HONEYPOT]: "spam" }), d.deps)).toEqual({
      status: "sent",
    });
    expect(d.sent).toHaveLength(0);
  });

  it("asks a too-fast sender to try again and keeps their answers", async () => {
    for (const startedAt of ["", String(NOW - 1000), "nonsense"]) {
      const d = deps();
      const r = await handleContact(valid({ [STARTED_AT]: startedAt }), d.deps);
      expect(r.status, startedAt).toBe("tooFast");
      expect(r.status !== "idle" && r.status !== "sent" && r.values.name).toBe(
        "Jane",
      );
      expect(d.sent).toHaveLength(0);
    }
  });

  it("returns field errors with the answers kept", async () => {
    const d = deps();
    const r = await handleContact(valid({ email: "nope" }), d.deps);
    expect(r.status).toBe("invalid");
    if (r.status !== "invalid") throw new Error();
    expect(r.errors.email).toBeTruthy();
    expect(r.values.email).toBe("nope");
    expect(d.sent).toHaveLength(0);
  });

  it("sends one email the owner can reply to", async () => {
    const d = deps();
    expect(await handleContact(valid(), d.deps)).toEqual({ status: "sent" });
    expect(d.sent).toHaveLength(1);
    expect(d.sent[0]).toMatchObject({
      to: "owner@example.com",
      from: "Site <form@example.com>",
      replyTo: "jane@acme.com",
      subject: contactSubject({
        service: "Cloud Architecture",
        stage: "live",
        timeline: "asap",
        engagement: "review",
        name: "Jane",
        email: "jane@acme.com",
        link: "https://acme.com",
        timezone: "Europe/Berlin",
      }),
    });
  });

  it("says so when a limit is hit, keeping the answers", async () => {
    const d = deps({ ok: false, reason: "limit" });
    const r = await handleContact(valid(), d.deps);
    expect(r.status).toBe("limit");
    expect(r.status === "limit" && r.values.name).toBe("Jane");
  });

  it("never claims success when sending fails", async () => {
    for (const reason of ["error", "unconfigured"] as const) {
      const r = await handleContact(valid(), deps({ ok: false, reason }).deps);
      expect(r.status, reason).toBe("error");
    }
  });

  it("treats a sender that throws as a failed send", async () => {
    const d = deps();
    const r = await handleContact(valid(), {
      ...d.deps,
      send: async () => {
        throw new Error("boom");
      },
    });
    expect(r.status).toBe("error");
    expect(r.status === "error" && r.values.name).toBe("Jane");
  });
});
