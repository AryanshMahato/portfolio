import { describe, expect, it } from "vitest";
import { resumes } from "@/content";
import nextConfig from "../../next.config";

type Header = { source: string; headers: { key: string; value: string }[] };

const disposition = (list: Header[], source: string) =>
  list
    .find((h) => h.source === source)
    ?.headers.find((x) => x.key === "Content-Disposition")?.value;

describe("résumé downloads", () => {
  it("names every PDF and Word file", async () => {
    const list = (await nextConfig.headers?.()) as Header[];
    for (const v of resumes) {
      expect(disposition(list, `/resumes/${v.id}.pdf`)).toBe(
        `inline; filename="${v.fileName}"`,
      );
      expect(disposition(list, `/resumes/${v.id}.docx`)).toBe(
        `attachment; filename="${v.fileName.replace(/\.pdf$/, ".docx")}"`,
      );
    }
    expect(disposition(list, "/resume")).toBe(
      'attachment; filename="Aryansh-Mahato-Resume.pdf"',
    );
  });

  it("serves /resume from the Polyglot PDF", async () => {
    const rewrites = await nextConfig.rewrites?.();
    expect(rewrites).toEqual(
      expect.arrayContaining([
        { source: "/resume", destination: "/resumes/polyglot.pdf" },
      ]),
    );
  });
});
