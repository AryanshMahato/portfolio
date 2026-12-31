"use client";

import { useEffect, useState } from "react";
import { track } from "@/lib/analytics";

/** Copies the address and says what happened, in a live status message. */
export function CopyEmail({
  email,
  labels,
}: {
  email: string;
  labels: { copy: string; copied: string; copyFailed: string };
}) {
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 2000);
    return () => clearTimeout(t);
  }, [message]);

  async function copy() {
    try {
      if (!navigator.clipboard) throw new Error("no clipboard");
      await navigator.clipboard.writeText(email);
      setMessage(labels.copied);
      track("email-copy");
    } catch {
      setMessage(labels.copyFailed);
    }
  }

  return (
    <span className="inline-flex items-center gap-3">
      <button
        type="button"
        onClick={copy}
        className="font-mono text-[13px] text-muted underline-offset-2 hover:text-fg hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {labels.copy}
      </button>
      <output className="font-mono text-[13px] text-accent">{message}</output>
    </span>
  );
}
