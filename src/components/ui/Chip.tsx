import type { ReactNode } from "react";
import { NewTab } from "./NewTab";

/**
 * A skill chip. With `docs` (the tool's documentation URL) it links there in a new tab and reacts
 * to hover, logo included (the `group` class); without, it is static and nothing changes on hover.
 */
export function Chip({
  name,
  core = false,
  logo,
  docs,
}: {
  name: string;
  core?: boolean;
  logo?: ReactNode;
  docs?: string;
}) {
  const className = `inline-flex items-center gap-[7px] whitespace-nowrap border bg-panel px-2.5 py-[5px] font-mono text-[12.5px] ${
    core ? "border-accent text-fg" : "border-line-2 text-muted"
  }`;
  const content = (
    <>
      {logo ?? (
        <span
          aria-hidden="true"
          className={`size-[7px] ${core ? "bg-accent" : "bg-accent-2"}`}
        />
      )}
      {name}
    </>
  );
  return docs ? (
    <a
      href={docs}
      target="_blank"
      rel="noreferrer"
      className={`${className} group transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent`}
    >
      {content}
      {/* Says where the link goes ("Go docs", not just "Go"), for screen readers and crawlers. */}
      <span className="sr-only"> docs</span>
      <NewTab />
    </a>
  ) : (
    <span className={className}>{content}</span>
  );
}
