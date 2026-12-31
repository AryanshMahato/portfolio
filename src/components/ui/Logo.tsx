import { brandStyle } from "@/icons/brand";
import { logoFor, spriteId } from "@/icons/registry";

/** Theme-tinted tech logo from the /logos.svg sprite; brand colour on hover/focus (desktop). */
export function Logo({
  name,
  className = "size-3.5",
}: {
  name: string;
  className?: string;
}) {
  const logo = logoFor(name);
  if (!logo) return null;
  const brand = logo.kind === "si" ? brandStyle(logo.hex) : undefined;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
      className={`logo shrink-0 ${className}`}
      style={brand}
    >
      <use href={`/logos.svg#${spriteId(name)}`} />
    </svg>
  );
}
