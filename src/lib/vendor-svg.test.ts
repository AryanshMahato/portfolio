import { describe, expect, it } from "vitest";
import { cleanSvg, keepElements } from "./vendor-svg";

describe("cleanSvg", () => {
  it("strips colours and ids in either quote style", () => {
    expect(
      cleanSvg(`<path fill='#fff' class='a' style='x' id="b" d='M0 0'/>`),
    ).toBe(`<path d='M0 0'/>`);
  });

  it("strips masks and filters", () => {
    expect(
      cleanSvg(`<g mask="url(#m)" filter='url(#f)'><path d="M0 0"/></g>`),
    ).toBe(`<g><path d="M0 0"/></g>`);
  });

  it("keeps stroke-only artwork visible in the current colour", () => {
    expect(
      cleanSvg(`<path fill="none" stroke="#123" stroke-width="2" d="M0 0"/>`),
    ).toBe(
      `<path fill="none" stroke="currentColor" stroke-width="2" d="M0 0"/>`,
    );
  });

  it("drops strokes on filled shapes", () => {
    expect(
      cleanSvg(`<path fill="#f00" stroke="#000" stroke-width="3" d="M0 0"/>`),
    ).toBe(`<path d="M0 0"/>`);
  });
});

describe("keepElements", () => {
  it("returns the top-level elements a drop rule does not match", () => {
    expect(
      keepElements(`<rect width="1"/><g><path d="M0 0"/></g>`, (el) =>
        el.startsWith("<rect"),
      ),
    ).toEqual([`<g><path d="M0 0"/></g>`]);
  });

  it("fails when a drop rule matches nothing", () => {
    expect(() =>
      keepElements(`<g><path d="M0 0"/></g>`, (el) => el.startsWith("<rect")),
    ).toThrow(/matched nothing/);
  });
});
