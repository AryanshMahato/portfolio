import { describe, expect, it, vi } from "vitest";
import type { ResumeFile } from "./release";
import { type CompareDeps, compareFile, resumeFiles } from "./release-compare";

const enc = (s: string) => new TextEncoder().encode(s);
const PDF = enc("%PDF-1.7 x");
const DOCX = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 9]);

function deps(over: Partial<CompareDeps> = {}): CompareDeps {
  return {
    fetchLive: vi.fn(async () => ({ status: 200, bytes: PDF })),
    fetchNew: vi.fn(async () => ({ status: 200, bytes: PDF })),
    renderPages: vi.fn(async (_pdf: Uint8Array, label: string) => ({
      hashes: ["a", "b"],
      files: [`${label}-1.png`, `${label}-2.png`],
    })),
    extractDocx: vi.fn(async () => "same text"),
    writeDiff: vi.fn(async () => {}),
    keepPages: vi.fn(async () => {}),
    ...over,
  };
}

const pdf: ResumeFile = {
  variant: "go",
  format: "pdf",
  path: "/resumes/go.pdf",
};
const docx: ResumeFile = {
  variant: "go",
  format: "docx",
  path: "/resumes/go.docx",
};

describe("compareFile", () => {
  it("a live HTML page counts as new", async () => {
    const d = deps({
      fetchLive: vi.fn(async () => ({
        status: 200,
        bytes: enc("<!DOCTYPE html>"),
      })),
    });
    expect(await compareFile(pdf, d)).toEqual({ ...pdf, status: "new" });
    expect(d.renderPages).not.toHaveBeenCalled();
  });

  it("a 404 counts as new", async () => {
    const d = deps({
      fetchLive: vi.fn(async () => ({ status: 404, bytes: PDF })),
    });
    expect(await compareFile(pdf, d)).toEqual({ ...pdf, status: "new" });
  });

  it("a missing staged file fails the comparison", async () => {
    const d = deps({
      fetchNew: vi.fn(async () => ({
        status: 404,
        bytes: enc("<!DOCTYPE html>"),
      })),
    });
    await expect(compareFile(pdf, d)).rejects.toThrow(
      "staged build has no valid /resumes/go.pdf (status 404)",
    );
  });

  it("a staged HTML page in place of a file fails the comparison", async () => {
    const d = deps({
      fetchNew: vi.fn(async () => ({
        status: 200,
        bytes: enc("<!DOCTYPE html>"),
      })),
    });
    await expect(compareFile(pdf, d)).rejects.toThrow(
      "staged build has no valid /resumes/go.pdf (status 200)",
    );
  });

  it("identical PDF pages are unchanged", async () => {
    const d = deps();
    expect(await compareFile(pdf, d)).toEqual({ ...pdf, status: "unchanged" });
    expect(d.keepPages).not.toHaveBeenCalled();
  });

  it("changed PDF pages are reported and both sides kept", async () => {
    const d = deps({
      renderPages: vi.fn(async (_pdf: Uint8Array, label: string) => ({
        hashes: label.endsWith("old") ? ["a", "b"] : ["a", "x"],
        files: [`${label}-1.png`, `${label}-2.png`],
      })),
    });
    expect(await compareFile(pdf, d)).toEqual({
      ...pdf,
      status: "changed",
      pages: [2],
    });
    expect(d.keepPages).toHaveBeenCalledWith(
      "go",
      "old",
      [2],
      ["go-old-1.png", "go-old-2.png"],
    );
    expect(d.keepPages).toHaveBeenCalledWith(
      "go",
      "new",
      [2],
      ["go-new-1.png", "go-new-2.png"],
    );
  });

  it("Word files compare by text", async () => {
    const same = deps({
      fetchLive: vi.fn(async () => ({ status: 200, bytes: DOCX })),
      fetchNew: vi.fn(async () => ({ status: 200, bytes: DOCX })),
    });
    expect(await compareFile(docx, same)).toEqual({
      ...docx,
      status: "unchanged",
    });

    let call = 0;
    const differ = deps({
      fetchLive: vi.fn(async () => ({ status: 200, bytes: DOCX })),
      fetchNew: vi.fn(async () => ({ status: 200, bytes: DOCX })),
      extractDocx: vi.fn(async () => (call++ === 0 ? "old text" : "new text")),
    });
    expect(await compareFile(docx, differ)).toEqual({
      ...docx,
      status: "changed",
    });
    expect(differ.writeDiff).toHaveBeenCalledWith(
      "go.docx",
      "old text",
      "new text",
    );
  });
});

describe("resumeFiles", () => {
  it("lists the PDF then the Word file of each variant", () => {
    expect(resumeFiles(["polyglot", "go"]).map((f) => f.path)).toEqual([
      "/resumes/polyglot.pdf",
      "/resumes/polyglot.docx",
      "/resumes/go.pdf",
      "/resumes/go.docx",
    ]);
  });
});
