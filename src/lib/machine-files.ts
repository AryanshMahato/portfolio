import { jsonResume } from "@/lib/json-resume";
import { llmsFullTxt, llmsTxt } from "@/lib/llms";
import { resolveRecord } from "@/lib/record";
import { resumeMarkdown } from "@/lib/resume-markdown";

export interface MachineFile {
  path: string;
  contentType: string;
  body: () => string;
}

/** The machine-readable files, each prerendered at build by its route in src/app. */
export const MACHINE_FILES: MachineFile[] = [
  {
    path: "/resume.md",
    contentType: "text/markdown; charset=utf-8",
    body: () => resumeMarkdown(resolveRecord()),
  },
  {
    path: "/resume.json",
    contentType: "application/json; charset=utf-8",
    body: () => `${JSON.stringify(jsonResume(resolveRecord()), null, 2)}\n`,
  },
  {
    path: "/llms.txt",
    contentType: "text/plain; charset=utf-8",
    body: llmsTxt,
  },
  {
    path: "/llms-full.txt",
    contentType: "text/plain; charset=utf-8",
    body: llmsFullTxt,
  },
];

/** The route response for one machine file. */
export function machineFileResponse(path: string): Response {
  const file = MACHINE_FILES.find((f) => f.path === path);
  if (!file) throw new Error(`unknown machine file: ${path}`);
  return new Response(file.body(), {
    headers: { "Content-Type": file.contentType },
  });
}
