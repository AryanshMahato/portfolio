// Renders every résumé variant to public/resumes/<id>.pdf and .docx (git-ignored). Runs before
// `next build` and `next dev`, so the files always match the content of the commit being built.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resumes } from "@/content";
import { renderResumeDocx } from "@/lib/resume-docx";
import { renderResumePdf } from "@/lib/resume-pdf";

const out = join(import.meta.dir, "..", "public", "resumes");
mkdirSync(out, { recursive: true });
for (const v of resumes) {
  writeFileSync(join(out, `${v.id}.pdf`), await renderResumePdf(v.id));
  writeFileSync(join(out, `${v.id}.docx`), await renderResumeDocx(v.id));
}
console.log(`résumés: ${resumes.length} PDF and Word files in public/resumes`);
