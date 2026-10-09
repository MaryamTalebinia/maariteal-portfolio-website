# Migration plan: legacy CMS to Payload

This runbook moves the existing portfolio into the Payload integration on
`feat/cms`. It does not execute a production migration. For configuration and
editor details, see [Payload CMS setup](payload-cms.md).

## 1. Record the release and recovery targets

- Assign a deployment owner and a content reviewer; agree on an editing freeze
  and a cutover window.
- Record the exact release commit, current production deployment, production
  domain, and existing environment configuration in the deployment record.
  Keep credentials in the environment manager, outside this document.
- **Before merging `feat/cms` or running any migration**, back up the legacy
  `DATABASE_URL` database and any existing production `CMS_DATABASE_URL`
  database. Use the provider's backup/snapshot facility or existing PostgreSQL
  backup tooling. Store backups privately outside Git, record their timestamps
  and database targets, and verify recovery into a separate database. A local
  CMS backup does not cover production. If a new CMS destination is empty,
  record that explicitly. Retain the existing Blob store: imported images
  continue to reference its URLs.
- Capture a source inventory: total projects, published/draft counts, project
  IDs, gallery counts and order, metadata, timestamps, and current public URLs.
- Preserve the previous working deployment for rollback. Do not delete legacy
  tables, uploads, or authentication configuration during cutover.

**Exit condition:** the source inventory and recovery targets are recorded,
and verified production backups exist before merge and migration.

## 2. Prepare isolated environments

Use three distinct databases: the existing legacy source, a rehearsal Payload
database, and a clean production Payload database. Do not use the local test
database as the production destination; sample projects can collide with
imported IDs and cause real projects to be skipped.

| Variable | Rehearsal / preview | Production |
| --- | --- | --- |
| `DATABASE_URL` (or `POSTGRES_URL`) | Legacy source for import | Retain for rollback; import reads it |
| `CMS_DATABASE_URL` | Separate rehearsal Postgres database | Separate clean production Postgres database |
| `PAYLOAD_SECRET` | Stable secret for rehearsal | Separate stable production secret |
| `BLOB_READ_WRITE_TOKEN` | Intended preview Blob store | Intended production Blob store |
| `CMS_ENABLED` | `1` when testing the imported site | `1` for the cutover release |
| `CMS_LOCAL_UPLOADS` | `0` on Vercel | `0` |
| `NEXT_PUBLIC_SITE_URL` | Preview origin | Canonical production origin |

Keep legacy auth settings available for the previous deployment. Bootstrap
`CMS_ADMIN_EMAIL` and `CMS_ADMIN_PASSWORD` only in the controlled environment
used to create the initial administrator; remove them after account creation.
Use production credentials distinct from the local test account.

**Exit condition:** preview and production database/storage targets are
identified, with a recovery path for each.

## 3. Rehearse the migration

Run from the selected release checkout. The import and user scripts load
`.env.local`; verify its target configuration before running write commands.
The Payload CLI must receive the same target environment.

```sh
pnpm install --frozen-lockfile
pnpm cms:migrate
pnpm cms:create-user
pnpm cms:import
pnpm cms:import -- --write
pnpm typecheck
pnpm test
pnpm build
```

Apply all checked-in migrations in order:

1. `20261009_082917_initial_payload`: creates the Payload schema.
2. `20261009_091841_project_slugs`: adds unique project slugs and backfills
   existing Payload projects without changing their timestamps.
3. `20261009_094037_mcp_oauth`: adds durable OAuth connection and credential
   storage for MCP. MCP remains optional and needs `MCP_ENABLED=1` to activate.
4. `20261009_094808_content_editing`: adds content indexes and database checks
   for duplicate sibling and root page URLs. Resolve existing duplicate URLs
   before retrying if the migration fails; do not discard page content.
5. `20261009_095650_official_mcp`: adds the official MCP plugin's API-key
   and permission schema. Keep native API-key access limited to the intended
   content collections.
6. `20261009_102915_project_rich_text`: converts existing project bodies to
   Lexical paragraphs while preserving text and timestamps. Verify body text
   parity after migration. Down migration returns plain text and loses formatting.
7. `20261009_103833_project_pages`: adds project-owned pages with unique URLs,
   a single-location check, and a project deletion constraint. Root page URLs
   remain unchanged. Verify `/project/page` and deeper paths, breadcrumbs,
   project page links, and hiding an unpublished project's subtree from routes
   and the sitemap. Move project pages before attempting a down migration.

The import dry run reports source project and image counts. The write run
preserves project IDs, publication state, body, excerpt, cover URLs, YouTube
links, display order, SEO fields, original timestamps, and ordered gallery URLs
with descriptions. It generates unique slugs and advances the project ID
sequence so later projects do not collide with imported IDs.

The importer does **not** migrate administrator accounts, sessions, provider
API keys, AI generation settings, or media binaries. Imported images remain
URL references rather than new Media library entries. Pages are authored in
Payload separately; the importer reads only `posts` and `post_images`.

An interrupted import can resume: existing IDs are skipped. This also means
rerunning it does not synchronize edits or deletions from the source. If source
content changes after rehearsal, use a clean destination for the final import
or explicitly reconcile the differences before cutover.

**Exit condition:** the rehearsal completes and logs are retained without secrets.

## 4. Validate content and public behavior

Compare source and destination with an authenticated CMS account so drafts are
included. Check every project against the inventory; matching counts alone
will not detect skipped IDs with different content.

- Match IDs, publication state, text, display order, gallery order, image
  descriptions, video URLs, SEO fields, and preserved timestamps.
- Check actual image loading from original URLs and upload a new image through
  Payload to verify Blob storage. Delete only the verification upload afterward.
- Check homepage ordering, image thumbnails, automatic YouTube thumbnails, and
  centered play icons; open the project and verify its video playback.
- Create a temporary parent/child page and confirm breadcrumbs and nested
  URLs. Confirm that an unpublished parent hides its descendants from the site
  and sitemap. Remove the temporary pages afterward.
- Verify published projects are public, drafts return 404 publicly, and
  anonymous users cannot mutate content or manage CMS users.
- Verify `/cms` login, project editing, the Edit button, and `/admin` redirect.
  Confirm legacy `/api/*` endpoints return 410 after cutover, while
  `/api/cms/*` continues to work.
- Verify canonical URLs, social metadata, structured data, `/robots.txt`,
  `/sitemap.xml`, and the intended production origin in a production-configured
  preview before promoting the release.

### Resolve the URL transition before release

Projects now use `/<slug>`. The current implementation intentionally returns
404 for `/posts/<id>` and `/posts/*`; it does not create redirects from old
project URLs or from previously edited slugs.

Export an old URL → new slug mapping and confirm which behavior is intended
before cutover. If existing links must continue working, implement and test
explicit redirects before releasing. Otherwise, record the accepted 404
behavior and update controlled links to the new URLs. Slug edits after launch
also require a link update or an explicit redirect.

**Exit condition:** the content reviewer accepts parity, public checks pass,
and the URL transition is resolved.

## 5. Perform the production cutover

1. Freeze legacy CMS editing and capture the final inventory and backup. Keep
   editing frozen until the new site is verified or rollback is complete.
2. Point the controlled migration environment at the clean production Payload
   database and intended production Blob store. Confirm the legacy source and
   CMS destination are different databases.
3. Apply migrations, create the production administrator, run the import dry
   run, and then run the write import using the commands above. Remove the
   bootstrap administrator variables afterward.
4. Repeat content parity checks against the frozen source. Ensure no local or
   rehearsal sample content exists in the production database.
5. Configure the Vercel release with the production CMS variables and
   `CMS_ENABLED=1`. Deploy the validated release commit and verify its
   production-configured deployment before promoting it to the public domain.
   Environment changes require a new deployment; they are not a live toggle.
6. Repeat the public smoke checks on the production domain, including a real
   administrator login and one reversible content edit. Monitor server errors,
   database connections, image requests, and CMS API responses.
7. When checks pass, announce that editing moves to `/cms` and release the
   editing freeze. Record the deployed commit and validation results.

Do not put migrations or content imports into automatic preview builds.
Pause cutover if parity fails, required uploads or video playback fail, login
fails, or public routes expose drafts or return unexpected errors.

## 6. Roll back if required

1. Freeze Payload editing. Back up the CMS database and retain newly uploaded
   Blob objects; list all content changes made after cutover.
2. Restore/promote the recorded previous working deployment with its legacy
   database, auth settings, and content source. Verify its homepage, old
   project URLs, administrator login, images, and sitemap on the public domain.
3. Keep both databases and Blob stores intact for investigation and retry.
   Reconcile Payload-only edits before resuming legacy editing or attempting
   another migration; there is no automatic reverse import.

`CMS_ENABLED=0` switches the current branch's homepage data and admin back to
the legacy source, but it is **not a complete rollback**: this branch removed
the `/posts/*` routes. Use the previous deployment to restore the former public
route behavior. Do not run destructive down migrations as the rollback method.

## 7. Complete the handover

- Confirm editors can manage projects, covers, videos, SEO, and nested pages.
  Existing AI generation tools are not part of the Payload editor.
- Record how production accounts will be recovered: password reset email is
  not configured; account/password management currently needs an authenticated
  administrator or a controlled recovery procedure.
- Retain backups and the legacy system through the agreed observation period.
  Retire legacy resources only after validation, content reconciliation, and
  explicit approval to remove them.
- Keep the URL mapping, import logs, parity results, deployment identifier,
  and recovery targets with the release record.
