# aryansh.dev

Source for [aryansh.dev](https://aryansh.dev), the personal site of Aryansh Mahato: case studies,
résumés, a `/uses` page and a contact form, with machine-readable versions (`/resume.md`,
`/resume.json`, `llms.txt`, JSON-LD) for search engines and AI agents.

## Stack

Bun, Next.js 16 (App Router, React Server Components), React 19, TypeScript, Tailwind CSS v4,
Biome, Vitest and Playwright. Hosted on Vercel. Architecture diagrams are drawn from text by
`packages/diagram`, a small diagram engine (text format, ELK layout, SVG).

## Commands

```bash
bun install
bun dev                  # http://localhost:3000 (renders the résumés first)
bun run build            # production build (needs no environment variables)
bun run check            # Biome lint and format check
bun run test             # unit tests
bun run test:e2e         # browser tests (builds and serves on :3100)
bun run check:workflows  # checks the CI and release workflows
```

Optional environment variables are listed in `.env.example`.

## Layout

```
src/app/           routes
src/content/       every personal fact, typed; case-study diagrams in src/content/diagrams/
src/lib/           rendering, résumé, SEO and release helpers
packages/diagram/  the diagram engine
tests/e2e/         Playwright specs
```

## Releases

Pushing to `main` deploys nothing. Production changes only through a `release/YYYY-MM-DD` tag,
which stages a build for review before it is promoted. See `docs/releasing.md`.

## Licence

The code is under the MIT licence. The content (everything in `src/content/` and the generated
résumé files) is all rights reserved. Third-party files keep their own licences. See `LICENSE`.
