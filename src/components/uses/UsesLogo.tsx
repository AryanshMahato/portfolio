import type { UsesItem } from "@/content";
import { brandStyle } from "@/icons/brand";
import { usesLogoFor, usesLogoId } from "@/icons/uses-logos";

/**
 * A /uses tool's logo from the /uses-logos.svg sprite, theme-tinted with a brand colour on
 * hover (desktop, Simple Icons only). Tools without a usable logo get a monogram tile; its
 * letters come from `data-mono` through CSS, so text readers never see them glued to the name.
 */
export function UsesLogo({ item }: { item: UsesItem }) {
  const logo = usesLogoFor(item.name);
  if (!logo)
    return (
      <span
        aria-hidden="true"
        data-mono={item.mono}
        className="grid size-5 shrink-0 place-items-center border border-line-2 font-mono text-[9px] leading-none text-muted before:content-[attr(data-mono)]"
      />
    );
  const brand = logo.kind === "si" ? brandStyle(logo.hex) : undefined;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
      className="logo size-5 shrink-0"
      style={brand}
    >
      <use href={`/uses-logos.svg#${usesLogoId(item.name)}`} />
    </svg>
  );
}
