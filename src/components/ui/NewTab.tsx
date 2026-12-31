/**
 * Marks a `target="_blank"` link: screen readers hear "(opens in a new tab)"; with `arrow`, a
 * small ↗ sits in the link's top-right corner (the link must be `relative`). Put it last in the
 * link so text readers get the link's own words first.
 */
export function NewTab({ arrow = false }: { arrow?: boolean }) {
  return (
    <>
      {arrow ? (
        <span
          aria-hidden="true"
          className="absolute top-2.5 right-3 font-mono text-xs text-faint"
        >
          ↗
        </span>
      ) : null}
      <span className="sr-only"> (opens in a new tab)</span>
    </>
  );
}
