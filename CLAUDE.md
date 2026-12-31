# aryansh.dev

This Next.js version has breaking changes: read the relevant guide in `node_modules/next/dist/docs/`
before writing code, and heed deprecation notices.

Personal site of Aryansh Mahato (Tech Lead & Cloud Architect). It serves three audiences equally:
consulting clients, hiring managers / ATS / AI agents, and developers reading the blog. The home
page is a dark bento grid. The blog will live at `/blog`; until it is built (PORT-36), `/blog` is a
"coming soon" page linking the old posts at `blogs.aryansh.dev`.

- Specs and plans live in the private notes repo, cloned into `docs/superpowers/` (ignored here,
  never committed): overall spec `docs/superpowers/specs/2026-11-24-portfolio-overhaul-design.md`
  (read before feature work), plans in `docs/superpowers/plans/`. Save new specs and plans there
  and commit them in that repo.
- Work tracking: Plane, workspace `monolith`, project "Portfolio and Resume Overhaul" (PORT)

## Stack

Bun · Next.js 16 (App Router, React Server Components) · React 19 · TypeScript strict ·
Tailwind CSS v4 · Biome · Vitest · Playwright. Planned for phase 2: Motion (`motion/react`),
`cmdk` (⌘K palette), `lucide-react`. Hosted on Vercel Hobby.

## Commands

```bash
bun dev               # dev server on :3000 (renders the résumés first)
bun run build         # production build (must pass with no .env)
bun run check         # Biome lint + format check
bun run check:workflows  # assert the CI and release workflow facts (docs/releasing.md)
bun run format        # Biome format --write
bun run test          # Vitest unit tests (src/**/*.test.ts)
bun run test:e2e      # Playwright smoke tests (builds, serves on :3100)
bun run diagram:preview [file.diagram]  # live diagram preview on :4173
bun run build:world-dots  # regenerate the timezone tile's map dots (src/lib/world-dots.ts)
bun run build:resumes  # render résumé PDF and Word files to public/resumes (runs before dev and build)
bun run vendor:og-fonts  # re-download the link-preview image fonts into src/app/_og/fonts
```

Run `bun run check && bun run test` before every commit; `bun run test:e2e` before finishing a
feature.

## Layout

```
src/app/        routes (App Router)
src/content/    all personal data, typed (see src/content/CLAUDE.md); diagrams in src/content/diagrams/
packages/diagram/  @aryansh/diagram: text format, ELK layout, SVG, enhance script, preview
diagram.config.ts  the site's diagram fonts, logos, widths and preview theme
tests/e2e/      Playwright specs
docs/releasing.md  how releases work
docs/superpowers/  private notes clone (specs, plans, questionnaire, launch checklist); not in this repo
```

## Rules

- **NDA (the repo will be public, so git history counts too):**
  - Never name a client. Credit the employer (SourceFuse Technologies, AffordMedical
    Technologies), never the client.
  - Never use real internal product, project or component names. Use generic, descriptive ones
    ("Partner Lifecycle Platform", "pipeline orchestrator").
  - Name third-party tools in a client's stack by category (CRM, issue tracker, BI platform), not
    by brand. General skills lists are fine.
  - No client data shapes, field names or business rules. Diagrams are simplified and generic.
  - Keep numbers non-identifying: prefer totals over per-interval rates. Project periods are
    shown as month and year (`Feb 2026`).
  - Never commit a real name, even in a draft, doc or test. Removing it later means rewriting
    history.
- **Discretion:** no content, copy or metadata may say "open to work", "available for hire",
  "hiring", "looking for", or "available for work". Neutral wording only ("get in touch"). The
  owner's employer may read the site. The phrase list lives in `src/lib/discretion.ts`;
  `src/content/content.test.ts` checks content and `tests/e2e/discretion.spec.ts` checks rendered
  HTML. Add every new page route to `pageRoutes()` in `src/lib/site-routes.ts`: it feeds the
  sitemap and `tests/e2e/routes.ts` (shared by the discretion, console and SEO specs and
  `scripts/console-probe.ts`). Machine-readable files go in `src/lib/machine-files.ts`.
- **No em dashes** (U+2014) anywhere: content, copy, metadata, docs, commits. Use commas, colons, full stops or parentheses. Checked by content.test.ts and the discretion e2e.
- All personal facts live in `src/content/`, never hard-coded in components.
- Content must be server-rendered: every fact must be in the HTML without JavaScript.
- Zero paid services. Free tiers only.
- Env vars (none are needed to build): `RESEND_API_KEY` (contact form email), `CONTACT_TO_EMAIL`,
  `CONTACT_FROM_EMAIL` (optional), `UMAMI_WEBSITE_ID` (analytics), `RESUME_PHONE` (the phone line
  on the résumé PDF and Word files; unset means none). Real values live in
  `.env.local` (never committed) and in Vercel. Tests never send email: Playwright runs the
  server with `RESEND_API_KEY` empty and a made-up `RESUME_PHONE`. Steps outside the code for
  go-live are in `docs/superpowers/launch-checklist.md` (private notes).
- Analytics (Umami Cloud) renders only on production builds with `UMAMI_WEBSITE_ID` set, served
  through `/_a` (next.config rewrites). Event names live in `src/lib/analytics.ts`; tag links
  with `trackAttrs(...)`, never with anything a visitor typed.
- Performance budget: Lighthouse ≥ 95 in all categories on mobile.
- Style: double quotes, semicolons, 2-space indent, `@/*` → `src/*`, no `any`. Biome is the
  source of truth.
- Commits: conventional commits (`feat(scope):`, `chore:`, `docs:`).
- Releases: production only comes from `release/YYYY-MM-DD` tags (stage, review, Promote in
  Vercel). Pushing to `main` deploys nothing. See `docs/releasing.md`.
