import { describe, expect, it } from "vitest";
import { LOGO_SKILLS, logoFor, logoId, spriteId } from "@/icons/registry";
import { buildSprite } from "@/icons/sprite";

describe("logo sprite", () => {
  const sprite = buildSprite();

  it("has one symbol per distinct logo, shared by every skill that uses it", () => {
    const art = (n: string) => {
      const l = logoFor(n);
      return l?.kind === "si" ? l.path : l?.body;
    };
    const distinct = new Set(LOGO_SKILLS.map(art)).size;
    expect(sprite.match(/<symbol /g)?.length).toBe(distinct);
    expect(spriteId("EKS")).toBe(spriteId("AWS"));
    expect(spriteId("GKE")).toBe(spriteId("Google Cloud (GCP)"));
    expect(spriteId("Go")).not.toBe(spriteId("AWS"));
    for (const n of LOGO_SKILLS)
      expect(sprite).toContain(`id="${spriteId(n)}"`);
  });

  it("uses stable, unique, url-safe ids", () => {
    expect(logoId("C#")).toBe("logo-csharp");
    expect(logoId("C++")).toBe("logo-cplusplus");
    expect(logoId("Node.js")).toBe("logo-node-js");
    const ids = LOGO_SKILLS.map(logoId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("is a standalone SVG document", () => {
    expect(sprite.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(
      true,
    );
  });
});
