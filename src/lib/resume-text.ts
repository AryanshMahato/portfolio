import { extractText, getDocumentProxy, getMeta } from "unpdf";

/** Collapses runs of whitespace so wrapped lines compare as one string. */
export function normalize(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/** The text of each page of a PDF, as a parser (and an ATS) reads it. */
export async function pdfPages(buf: Buffer): Promise<string[]> {
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const { text } = await extractText(pdf, { mergePages: false });
  return text;
}

export async function pdfText(buf: Buffer): Promise<string> {
  return (await pdfPages(buf)).join("\n");
}

export async function pdfTitle(buf: Buffer): Promise<string | undefined> {
  const meta = await getMeta(await getDocumentProxy(new Uint8Array(buf)));
  return (meta.info as { Title?: string } | undefined)?.Title;
}
