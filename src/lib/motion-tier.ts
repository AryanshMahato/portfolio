/** Reads the tier the inline head script decided (see app/head-script.ts). */
export function isRich(doc: Pick<Document, "documentElement">): boolean {
  return doc.documentElement.dataset.motion === "rich";
}
