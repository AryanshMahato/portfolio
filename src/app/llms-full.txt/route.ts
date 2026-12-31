import { machineFileResponse } from "@/lib/machine-files";

/** Generated from src/content and prerendered at build (see src/lib/machine-files.ts). */
export function GET(): Response {
  return machineFileResponse("/llms-full.txt");
}
