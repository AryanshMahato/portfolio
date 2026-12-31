import { type NextRequest, NextResponse } from "next/server";
import { resumes } from "@/content";
import { flagships } from "@/lib/projects";

/**
 * With cacheComponents a `notFound()` raised while rendering an unknown slug streams
 * after a 200 has been sent. Answer unknown case studies and résumés here so they return a
 * real 404. Known résumé files (/resumes/<id>.pdf and .docx) pass through to public/; any other
 * path under /resumes would otherwise fall through to the [id] page.
 */
export function proxy(request: NextRequest) {
  const [, section, id] = request.nextUrl.pathname.split("/");
  const known =
    section === "work"
      ? flagships().some((p) => p.slug === id)
      : resumes.some((v) => [v.id, `${v.id}.pdf`, `${v.id}.docx`].includes(id));
  if (known) return NextResponse.next();
  return NextResponse.rewrite(new URL("/not-found-route", request.url), {
    status: 404,
  });
}

export const config = { matcher: ["/work/:slug", "/resumes/:id"] };
