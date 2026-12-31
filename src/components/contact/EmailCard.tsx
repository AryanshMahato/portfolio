import { contact } from "@/content";
import { trackAttrs } from "@/lib/analytics";
import { CopyEmail } from "./CopyEmail";

/** The free-form way in, with the context that says when to use it. */
export function EmailCard({ email }: { email: string }) {
  const c = contact.card;
  return (
    <div data-email-card className="border border-line-2 bg-panel p-5 sm:p-6">
      <p className="font-mono text-xs uppercase tracking-[0.06em] text-faint">
        {c.tag}
      </p>
      <p className="mt-2 text-lg font-medium">{c.title}</p>
      <p className="mt-1 text-sm text-muted">{c.body}</p>
      <a
        data-email-bar
        href={`mailto:${email}`}
        {...trackAttrs("email-click", { place: "contact-card" })}
        className="mt-5 inline-flex max-w-full items-center gap-2.5 border border-accent bg-accent px-[18px] py-3 font-mono text-sm font-medium break-all text-on-accent transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {email} <span aria-hidden="true">→</span>
      </a>
      <div className="mt-3">
        <CopyEmail
          email={email}
          labels={{ copy: c.copy, copied: c.copied, copyFailed: c.copyFailed }}
        />
      </div>
    </div>
  );
}
