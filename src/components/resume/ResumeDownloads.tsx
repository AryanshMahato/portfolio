import { Button } from "@/components/ui/Button";
import type { ResumeVariant } from "@/content";
import { trackAttrs } from "@/lib/analytics";

/** View (optional), PDF and Word links for one résumé variant. */
export function ResumeDownloads({
  v,
  view = false,
}: {
  v: ResumeVariant;
  view?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-3">
      {view ? (
        <Button
          href={`/resumes/${v.id}`}
          variant={v.default ? "primary" : "ghost"}
        >
          View
        </Button>
      ) : null}
      <Button
        href={`/resumes/${v.id}.pdf`}
        download
        track={trackAttrs("resume-download", { variant: v.id, format: "pdf" })}
      >
        Download PDF
      </Button>
      <Button
        href={`/resumes/${v.id}.docx`}
        download
        track={trackAttrs("resume-download", { variant: v.id, format: "docx" })}
      >
        Download Word
      </Button>
    </div>
  );
}
