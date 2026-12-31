"use client";

import { useEffect, useRef, useState } from "react";
import { contact } from "@/content/contact";
import { trackAttrs } from "@/lib/analytics";

/**
 * Below lg: once the email card has scrolled out of view, a bar at the bottom keeps the email
 * option one tap away, with its own context. Hidden while the card is visible.
 */
export function EmailNudge({ email }: { email: string }) {
  const [show, setShow] = useState(false);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = document.querySelector("[data-email-card]");
    if (!card) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting));
    io.observe(card);
    return () => io.disconnect();
  }, []);

  // While the bar is on screen, keep scrolled-to and focused controls clear of it.
  useEffect(() => {
    const root = document.documentElement;
    const height = show ? (bar.current?.offsetHeight ?? 0) : 0;
    root.style.scrollPaddingBottom = height ? `${height + 8}px` : "";
    return () => {
      root.style.scrollPaddingBottom = "";
    };
  }, [show]);

  return (
    <div
      ref={bar}
      data-email-nudge
      hidden={!show}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line-2 bg-bg/90 backdrop-blur-md lg:hidden"
    >
      <div className="wrap flex items-center justify-between gap-4 py-3">
        <span className="text-sm text-muted">{contact.nudge.lead}</span>
        <a
          href={`mailto:${email}`}
          {...trackAttrs("email-click", { place: "contact-bar" })}
          className="inline-flex items-center gap-2 border border-accent bg-accent px-4 py-2.5 font-mono text-sm font-medium text-on-accent"
        >
          {contact.nudge.button} <span aria-hidden="true">→</span>
        </a>
      </div>
    </div>
  );
}
