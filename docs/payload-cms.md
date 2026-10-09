# Payload CMS setup

For the production migration sequence, validation gates, and rollback steps,
see the [CMS migration plan](cms-migration-plan.md).

Payload runs in the Next.js application at `/cms`, with its REST API at
`/api/cms`. Projects use editable slugs at `/<slug>`. The `/posts/*` routes have been removed and return 404. Pages can select
a parent page and appear at `/parent/child`, with breadcrumbs. Unpublished
pages and projects are hidden from public routes and API requests. Hiding a
parent also hides its descendants on the website and sitemap.

## Configure a database and uploads

Use a **separate Neon/Postgres database** for `CMS_DATABASE_URL`. The existing
`DATABASE_URL` remains the read-only source for the import and powers the old
CMS until cutover. Payload does not automatically push schema changes: use the
checked-in migrations in each environment.

Copy `.env.example` to `.env.local` and supply:

- `CMS_DATABASE_URL`: Payload database connection string.
- `PAYLOAD_SECRET`: a random secret (`openssl rand -base64 32`).
- `BLOB_READ_WRITE_TOKEN`: Vercel Blob read/write token. Uploads go directly
  from the browser to Blob, avoiding Vercel's server upload size limit.
- `CMS_ENABLED=0`: keep the original website content source during preparation.
- Existing database and authentication variables until the cutover.

On Vercel, the media library requires Blob storage. For local testing, set
`CMS_LOCAL_UPLOADS=1` to store uploads in the ignored `.local-cms/media` directory.
This option is disabled when running on Vercel. Imported images use their original
URLs, so the original Blob store must remain available.

## Initialize and import

```sh
pnpm install --frozen-lockfile
pnpm cms:migrate
```

Set `CMS_ADMIN_EMAIL` and `CMS_ADMIN_PASSWORD` locally (at least 12 characters),
then create the first account **before making the CMS publicly accessible**:

```sh
pnpm cms:create-user
```

Remove these two account bootstrap variables afterward. Existing custom CMS
passwords and sessions are not imported. Subsequent accounts are managed in
Payload by an authenticated administrator.

Password reset emails require a production email adapter; one is not configured
in this integration. Account creation and password changes inside the editor
work without an email provider.

Preview the content import, then run it:

```sh
pnpm cms:import
pnpm cms:import -- --write
```

The importer reads the legacy tables without initializing or changing them.
It imports unpublished projects too, preserves IDs and original timestamps, generates project slugs,
copies gallery order and descriptions, and skips IDs already imported on a
repeat run. It does not overwrite changes made in Payload. Pause editing in
the old CMS while doing the final import; edits made there after importing an
ID will not be copied by re-running the script.

Open `/cms` and verify project counts, ordering, images, video links, and SEO
fields. Set `CMS_ENABLED=1` in local configuration and check the home page,
existing project URLs, nested pages, unpublished content, and sitemap.

## Deploy on Vercel

Add `CMS_DATABASE_URL`, `PAYLOAD_SECRET`, `BLOB_READ_WRITE_TOKEN`,
`CMS_ENABLED=1`, and `NEXT_PUBLIC_SITE_URL` to the intended Vercel environment.
Use a separate CMS database for previews rather than production's database.
Apply migrations to the target database before deploying the new app. The project-slug migration backfills URLs for already imported projects without changing their timestamps. Do not
run migrations or imports automatically in every preview build.

After cutover, `/admin` redirects to `/cms`, old sessions no longer authorize
the legacy content/upload APIs, and the public site reads Payload exclusively.
Legacy AI content/SEO generation tools are not part of the Payload editor; SEO
fields remain editable manually. Keep the old database for rollback. Setting
`CMS_ENABLED=0` returns the homepage data and admin to the original source,
but does not restore the removed `/posts/*` routes. A complete rollback uses
the previous working deployment. Edits made only in Payload will not appear
in the old database.

## Content editing

- **Projects:** slugs are generated from titles for new/imported projects and stay stable when titles change. You can edit the slug; previous slug paths are not automatically redirected. Slugs cannot conflict with root CMS pages or reserved routes. Edit title, description, body, SEO, publication, YouTube link,
  display order, and gallery order. Uploaded cover/gallery images take
  precedence over imported URL fields.
- **Pages:** enter a lowercase URL segment, select an optional parent, and
  compose rich text. Duplicate sibling slugs and circular ancestry are rejected.
  Reserved top-level routes cannot be used for pages. Changing a parent's slug
  updates descendant breadcrumbs; old page paths are not automatically redirected.
- **Images:** upload to Blob and provide an image description.

The public site fetches current CMS content per request; no redeploy is needed
for content edits. Existing project presentation and reviewed SEO behavior are
preserved, and page entries are included in the sitemap. CMS pages are reachable
by their URLs and breadcrumbs; the existing portfolio header is unchanged.

## Schema development

```sh
pnpm cms:types
pnpm cms:importmap
pnpm payload migrate:create
pnpm cms:migrate
pnpm typecheck
pnpm test
pnpm build
```

Commit generated types, import maps, migration files, and the lockfile along
with schema changes. Payload packages must use the same version.

Official references: [installation](https://payloadcms.com/docs/getting-started/installation),
[Postgres](https://payloadcms.com/docs/database/postgres),
[Vercel Blob](https://payloadcms.com/docs/upload/storage-adapters), and
[nested pages](https://payloadcms.com/docs/plugins/nested-docs).
