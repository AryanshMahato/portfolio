// Download names and headers for the generated résumé files. Relative imports only: next.config.ts
// loads this module, and the @/ alias is not available there.
import type { ResumeVariant } from "../content/types";

/** The Word download name: the PDF's name with .docx. */
export function docxFileName(v: ResumeVariant): string {
  return v.fileName.replace(/\.pdf$/, ".docx");
}

const disposition = (kind: "inline" | "attachment", name: string) => [
  { key: "Content-Disposition", value: `${kind}; filename="${name}"` },
];

/** next.config headers: PDFs open in the browser, Word files download, /resume downloads the default PDF. */
export function resumeFileHeaders(variants: ResumeVariant[]) {
  const def = variants.find((v) => v.default);
  return [
    ...variants.flatMap((v) => [
      {
        source: `/resumes/${v.id}.pdf`,
        headers: disposition("inline", v.fileName),
      },
      {
        source: `/resumes/${v.id}.docx`,
        headers: disposition("attachment", docxFileName(v)),
      },
    ]),
    ...(def
      ? [
          {
            source: "/resume",
            headers: disposition("attachment", def.fileName),
          },
        ]
      : []),
  ];
}

/** next.config rewrites: /resume serves the default variant's PDF. */
export function resumeRewrites(variants: ResumeVariant[]) {
  const def = variants.find((v) => v.default);
  return def
    ? [{ source: "/resume", destination: `/resumes/${def.id}.pdf` }]
    : [];
}
