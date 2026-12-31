# Releasing

Production only changes through a release tag. Pushing to `main` runs quick checks
(`.github/workflows/ci.yml`) and deploys nothing: `vercel.json` turns Vercel's automatic Git
deployments off.

## Cut a release

```bash
git checkout main && git pull
git tag release/2026-12-31          # today's date; a second release the same day: release/2026-12-31-2
git push origin release/2026-12-31
```

Any other tag name fails the run at its first step and deploys nothing.

## What the run does

`.github/workflows/release.yml`, one release at a time:

1. **verify:** lint, unit tests, the workflow check and the full browser test suite. A failure
   stops everything.
2. **stage:** Vercel builds production from the tag **without** putting it on `aryansh.dev`
   (`vercel deploy --prod --skip-domain`). The build uses the env vars stored in Vercel,
   including `RESUME_PHONE`, the phone line on the résumé PDF and Word files.
3. **compare:** downloads the résumés from the staged build (exactly what will ship, phone
   included) and compares them with the live ones: PDFs page by page as images, Word files as
   text. A live file that doesn't exist yet counts as "new"; a file missing from the staged build
   fails the job.
4. **lighthouse:** mobile scores for the staged home page and one case study. Below 95 fails this
   job, but the draft still appears with a warning.
5. **draft:** a draft GitHub Release named after the tag, with the staged link, links to every
   résumé file on it, the comparison (changed pages attached as `-old` / `-new` images, Word
   changes as `.diff` files), the Lighthouse table and the commits since the last release.

Watch it under the repo's Actions tab, or `gh run watch`.

## Review and ship

1. Open the draft release (Releases, Drafts). Open the staged link and look over the site.
   Open any résumé marked **changed** and its attached images.
2. In Vercel, the project, Deployments: find the staged deployment (same URL as in the draft),
   open its menu (…) and click **Promote**. The domain moves to that build without rebuilding,
   so what you checked is what goes live.
3. Back on GitHub, **Publish** the draft. It becomes the record of what is live.

Not happy with it? Do nothing: the staged build never goes live. Delete the draft and the tag
(`git push origin :refs/tags/release/2026-12-31`), fix on `main`, cut a new tag.

## Roll back

Vercel, the project, **Instant Rollback**. On Hobby this goes back to the immediately previous
production deployment only, with no rebuild. To go further back, tag an older commit as a new
release and promote it.

After a rollback Vercel turns off automatic domain assignment; that doesn't affect this flow,
since every release is promoted by hand.

## When something fails

- **verify failed:** read the failing step in the run, fix on `main`, delete the tag and push it
  again (or cut `-2`).
- **stage failed at "Check aryansh.dev was not assigned":** Vercel ignored `--skip-domain` and the
  build went live without a click. Use Instant Rollback now, then switch `STAGE_MODE` to `preview`
  as below.
- **stage failed with an error about `--skip-domain`:** Hobby refused staged builds. Set
  `STAGE_MODE: preview` in `release.yml`. The flow stays the same, but Promote then rebuilds the
  preview for production from the same commit. Add `RESUME_PHONE` to Vercel's Preview
  environment too, or the staged résumés (and so the comparison) lack the phone line.
- **compare failed:** usually the live site or the staged build was unreachable, or the staged
  build is missing a résumé file (the log names it). Re-run the job from the Actions tab once the
  cause is fixed.
- **Token expired:** the stage job fails with an authentication error. The token
  (`github-releases`) lasts one year: create a new one in Vercel, Account Settings, Tokens, and
  update the `VERCEL_TOKEN` repository secret.

## Secrets

Repository secrets (Settings, Secrets and variables, Actions):

| Name | What | Status |
| --- | --- | --- |
| `VERCEL_TOKEN` | Vercel access token `github-releases` (one year) | required |
| `VERCEL_ORG_ID` | Vercel account ID | required |
| `VERCEL_PROJECT_ID` | Vercel project ID | required |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | lets Lighthouse and the résumé comparison open staged builds behind Vercel login | later |

Vercel environment (the project, Settings, Environment Variables, Production): `RESUME_PHONE`,
`RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `UMAMI_WEBSITE_ID`, optionally `CONTACT_FROM_EMAIL`.

## Later: protect staged builds

Today staged and preview URLs are reachable by anyone who has the link. To protect them: Vercel,
the project, Settings, Deployment Protection, turn on **Vercel Authentication** with **Standard
Protection** (`aryansh.dev` stays public). Then generate **Protection Bypass for Automation** and
add it as `VERCEL_AUTOMATION_BYPASS_SECRET`. The Lighthouse and compare jobs send it to the
staged deployment automatically once set.

## Release attachments

Changed résumé pages and Word diffs are attached to the release. They show the same content as
the résumé files on the site, including the phone number the PDF and Word files carry. Drafts are
visible to repository collaborators only; publishing makes them public with the release.
