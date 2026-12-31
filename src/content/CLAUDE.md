# src/content

Single source of truth for every personal fact. UI, JSON-LD, `/resume.md`, `/resume.json` and
`llms.txt` all read from here, so they can never disagree. Spec paths below point into the private
notes clone at `docs/superpowers/` (not in this repo).

- Types live in `types.ts`; one module per collection; re-export from `index.ts`. Import via
  `@/content`.
- `experience` is ordered newest first; exactly one entry has `end: null` (the current role).
  Dates are `YYYY-MM`.
- `projects[].slug` is unique kebab-case. Each project is `tier: "card"` or `"flagship"`.
- A project becomes `flagship` only when its `caseStudy` passes `caseStudyProblems()`
  (`src/lib/case-study.ts`). Only flagships get a `/work/[slug]` page; everything else is a card.
  The owner fills `docs/superpowers/content/case-study-questionnaire.md` (private notes) per
  flagship.
- Case-study periods are `YYYY-MM`, shown as `MMM YYYY` via `formatPeriod()` (`src/lib/period.ts`).
- Diagrams are text files in `diagrams/`: `<slug>.diagram` for the case study and
  `<slug>.preview.diagram` for the simplified home-page version; `caseStudy.diagram` and
  `preview` hold those names. The format (nodes, connections, groups, pins, steps, sizes, fonts,
  hover notes, colours) is in `packages/diagram/GRAMMAR.md`. Preview
  while editing: `bun run diagram:preview src/content/diagrams/<file>.diagram`. Every diagram
  must parse with no errors or warnings and keep phone labels at 11px or more at 324px
  (`src/lib/diagrams.test.ts`); dense fan-outs inside groups usually need restructuring.
  `logo:<slug>` images use the registry's logo ids (`logo:aws`, `logo:postgresql`).
- `home.timezone` drives the home timezone tile: `hours` is the owner's online window in
  `home.tz` (`HH:MM`, wraps midnight when `end <= start`), `workday` is the visitor's working day,
  and `regions` are the tabs in order (the first is the default for visitors outside every
  region). `match` lists the browser zones that count as a region (`"Europe/"` is a prefix, other
  entries exact). Spec: `docs/superpowers/specs/2026-12-10-timezone-tile-design.md`.
- `resumes.ts` holds the résumé variants (Polyglot is the default and its summary is also
  `profile.summary`). `src/lib/resume.ts` builds every résumé from content; never hand-write
  résumé text elsewhere. The phone number comes from the `RESUME_PHONE` environment variable
  (`src/lib/resume-phone.ts`), never from a tracked file, and appears in the résumé PDF and Word
  files only, never in HTML, md, json, JSON-LD or `llms.txt`. Tests use the made-up
  `TEST_RESUME_PHONE` from `tests/test-phone.ts`. Spec: `docs/superpowers/specs/2026-12-29-resumes-design.md`.
- `/resume.md`, `/resume.json`, the llms files and JSON-LD render the full record
  (`resolveRecord()` in `src/lib/record.ts`): every skill, highlight and project, never the
  two-page cut, and never the phone. A test fails if any résumé fact is missing from it. Spec:
  `docs/superpowers/specs/2026-12-29-seo-agent-layer-design.md`.
- `socials` `credly` is the Credly profile (`credly.com/users/...`); each certification links its
  own badge.
- `contact.ts` holds the contact page copy and the triage form's options. Service options are
  service titles in `services` order, and "Technical Leadership" is never one of them (owner
  decision: next to "Ongoing support" it could read as side employment). Spec:
  `docs/superpowers/specs/2026-12-29-contact-design.md`.
- `org` must be a company from `experience` (spelled identically) or `"Personal"`.
- Never name clients. Credit the employer (e.g. SourceFuse Technologies). Diagrams are simplified
  and generic.
- The résumé (`Resume/Resume.pdf`, not committed) is the source of truth for facts unless the
  content-strategy spec records an owner correction.
- URLs are `https://` or `mailto:`.
- Follow the discretion rule in the root `CLAUDE.md`.
- **No em dashes** (U+2014) anywhere: content, copy, metadata, docs, commits. Use commas, colons, full stops or parentheses. Checked by content.test.ts and the discretion e2e.
- Run `bun run test` after every edit; `content.test.ts` checks these invariants.
